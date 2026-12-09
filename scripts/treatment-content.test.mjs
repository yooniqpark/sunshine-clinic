import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const root=new URL('../',import.meta.url),locales=['ko','en','ja','zh'];
const json=file=>JSON.parse(readFileSync(new URL(file,root),'utf8'));
function moduleFrom(file,overrides={}){
 const code=ts.transpileModule(readFileSync(new URL(file,root),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const exports={};new Function('require','exports','module',code)(name=>Object.hasOwn(overrides,name)?overrides[name]:name.startsWith('@/content/')?json(name.slice(2)):require(name),exports,{exports});return exports;
}
const concerns=moduleFrom('lib/concerns.ts'),devices=moduleFrom('lib/devices.ts');
let rows=[],queriedLocale=null;
const content=moduleFrom('lib/device-content.ts',{'server-only':{},'@/lib/devices':devices,'@yooniqpark/clinic-core/lib/prisma':{prisma:{siteContent:{findMany:async query=>{queriedLocale=query.where.locale;return rows;}}}}});
let currentLocale='ko',savedProcess=[];
function translator(namespace,locale){
 const dictionary=json(`messages/${locale}.json`);
 const lookup=key=>(namespace+'.'+key).split('.').reduce((value,part)=>value?.[part],dictionary);
 const t=(key,values={})=>{const value=lookup(key);assert.equal(typeof value,'string',`Missing ${locale}:${namespace}.${key}`);return value.replace(/<\/?accent>/g,'').replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??'{'+name+'}'));};
 t.raw=lookup;t.rich=t;return t;
}
const Faq=({items=[]})=>React.createElement('script',{type:'application/ld+json',dangerouslySetInnerHTML:{__html:JSON.stringify({'@type':'FAQPage',mainEntity:items.map(qa=>({name:qa.q,acceptedAnswer:{text:qa.a}}))})}});
const pass=({children})=>children;
const mockImage=({fill,priority,...props})=>{void fill;void priority;return React.createElement('img',props);};
const imports={
 '@/lib/concerns':concerns,'@/lib/devices':devices,
 '@/lib/device-content':{getEditableDeviceContent:async(locale,slug)=>{const device=devices.getDevice(locale,slug);return device?{...device,process:savedProcess,heroImage:null,heroImageMobile:null,detailImage:null,detailImageMobile:null}:null;}},
 '@/i18n/navigation':{Link:({children,...props})=>React.createElement('a',props,children)},'next/image':{default:mockImage,__esModule:true},
 'next/navigation':{notFound(){throw Error('NOT_FOUND');}},
 'next-intl/server':{setRequestLocale(locale){currentLocale=locale;},getTranslations:async value=>translator(typeof value==='string'?value:value.namespace,typeof value==='string'?currentLocale:value.locale)},
 '@yooniqpark/clinic-core/lib/settings':{getSettings:async()=>({phone:'02-421-7588',phoneHref:'tel:024217588'}),phoneVars:phone=>({phone,phoneIntl:phone})},
 '@yooniqpark/clinic-core/lib/seo':{pageSeo:value=>value,truncateDescription:value=>value.replace(/\s+/g,' ').trim().slice(0,155),localeUrl:(locale,path)=>'https://example.test/'+locale+path},
 '@yooniqpark/clinic-core/components/JsonLd':{FaqPageJsonLd:Faq,MedicalProcedureJsonLd:()=>null,MedicalProceduresJsonLd:()=>null,BreadcrumbJsonLd:()=>null},
 '@/components/Reveal':{Reveal:pass},'@/components/icons':{ArrowUpRightIcon:()=>null,ArrowIcon:()=>null},'../../../_components/RelatedJournal':{RelatedJournal:()=>null},
};
const detail=moduleFrom('app/[locale]/(site)/treatments/[category]/[device]/page.tsx',imports);
const category=moduleFrom('app/[locale]/(site)/treatments/[category]/page.tsx',imports);
const filler=moduleFrom('app/[locale]/(site)/treatments/anti-aging/filler/page.tsx',imports);
async function resolve(node){
 if(Array.isArray(node)){const children=await Promise.all(node.map(resolve));return children.map((child,index)=>React.isValidElement(child)&&child.key===null?React.cloneElement(child,{key:'resolved-'+index}):child);}
 if(!React.isValidElement(node))return node;
 if(typeof node.type==='function')return resolve(await node.type(node.props));
 return React.cloneElement(node,{},await resolve(node.props.children));
}
const render=async node=>renderToStaticMarkup(await resolve(node));
const escaped=value=>renderToStaticMarkup(React.createElement('span',null,value)).slice(6,-7);

test('public treatment records resolve only within the requested locale and correct category',()=>{
 for(const locale of locales){
  for(const slug of ['botox','general-scar','herpes','atopy','hair-loss'])assert.ok(concerns.getConcern(locale,slug),`${locale}/${slug}`);
  for(const slug of ['ellanse','vbeam'])assert.equal(devices.getDevice(locale,slug)?.category,slug==='ellanse'?'lifting':'whitening');
  assert.deepEqual(concerns.getConcernsByCategory(locale,'skin-disease').map(item=>item.slug),['atopy','psoriasis','hair-loss','herpes','athletes-foot','burns']);
  assert.ok(devices.getDevicesByCategory(locale,'lifting').some(item=>item.slug==='ellanse'));
  for(const name of ['lifting','anti-aging','whitening','acne'])assert.ok(devices.getDevicesByCategory(locale,name).every(item=>item.category===name));
 }
 assert.equal(concerns.getConcern('en','exosome'),null); // No untranslated KO fallback.
 assert.equal(concerns.getConcern('unsupported','herpes'),null);
 assert.deepEqual(concerns.getConcernsByCategory('unsupported','skin-disease'),[]);
 assert.deepEqual(devices.getDevicesByCategory('unsupported','lifting'),[]);
});

test('CMS process is locale-specific and only complete explicitly saved steps replace the neutral guide',async()=>{
 const previous=process.env.DATABASE_URL;process.env.DATABASE_URL='test-no-network';
 try{
  rows=[{field:'process',value:JSON.stringify([{step:'01',title:'Saved title',body:'Saved body'},{step:'02',title:'',body:'Invalid incomplete step'}])}];
  const device=await content.getEditableDeviceContent('en','ellanse');assert.equal(queriedLocale,'en');assert.deepEqual(device.process,[{step:'01',title:'Saved title',body:'Saved body'}]);
  rows=[{field:'process',value:'{"not":"an array"}'}];assert.deepEqual((await content.getEditableDeviceContent('en','ellanse')).process,[]);
  assert.equal(await content.getEditableDeviceContent('unsupported','ellanse'),null);
 }finally{if(previous===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=previous;rows=[];}
});

test('nine formerly untranslated routes render translated body and matching visible and structured FAQ',async()=>{
 for(const locale of ['en','ja','zh'])for(const [name,group] of [['botox','anti-aging'],['general-scar','acne'],['herpes','skin-disease']]){
  const record=concerns.getConcern(locale,name),html=await render(await detail.default({params:Promise.resolve({locale,category:group,device:name})}));
  assert.ok(html.includes(escaped(record.name)));assert.doesNotMatch(html,/[가-힣]/);
  const faq=JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)[1]);
  assert.equal((html.match(/<details\b/g)||[]).length,record.faq.length);assert.equal(faq.mainEntity.length,record.faq.length);
  for(const [index,item] of record.faq.entries()){assert.equal(faq.mainEntity[index].name,item.q);assert.equal(faq.mainEntity[index].acceptedAnswer.text,item.a);assert.ok(html.includes(escaped(item.q)));assert.ok(html.includes(escaped(item.a)));}
 }
});

test('disease pages use neutral visit guidance and valid saved device process wins over the default',async()=>{
 const html=await render(await detail.default({params:Promise.resolve({locale:'ko',category:'skin-disease',device:'herpes'})}));
 assert.match(html,/항바이러스/);assert.match(html,/진료 계획 안내/);assert.doesNotMatch(html,/카트리지|샷 수|표면 마취/);
 savedProcess=[{step:'01',title:'Approved saved process',body:'Actual saved process body'}];
 try{const html=await render(await detail.default({params:Promise.resolve({locale:'ko',category:'lifting',device:'ellanse'})}));assert.match(html,/Approved saved process/);assert.match(html,/Actual saved process body/);assert.doesNotMatch(html,/진료 계획 안내/);}
 finally{savedProcess=[];}
});

test('all category locales retain their layout without nonvisible FAQ schema and metadata includes local topic',async()=>{
 for(const locale of locales)for(const name of ['lifting','anti-aging','whitening','acne','skin-disease']){
  const params=Promise.resolve({locale,category:name}),html=await render(await category.default({params}));
  assert.doesNotMatch(html,/FAQPage/);assert.ok(html.includes('<h1'));assert.ok(html.includes('/treatments/'+name));
  const metadata=await category.generateMetadata({params});assert.ok(metadata.title.includes(translator('v2.treatments.categories.'+name,locale)('label')));assert.match(metadata.title,/잠실|Jamsil|蚕室/);
 }
});

test('restored device locales resolve while wrong-category and untranslated routes do not invent metadata or content',async()=>{
 for(const [locale,name,group] of [['ja','ellanse','lifting'],['zh','ellanse','lifting'],['zh','vbeam','whitening']]){
  const params=Promise.resolve({locale,category:group,device:name}),html=await render(await detail.default({params}));assert.ok(html.includes(escaped(devices.getDevice(locale,name).name)));assert.doesNotMatch(html,/[가-힣]/);assert.match((await detail.generateMetadata({params})).title,/蚕室/);
 }
 const bad=Promise.resolve({locale:'en',category:'lifting',device:'vbeam'});assert.deepEqual(await detail.generateMetadata({params:bad}),{});await assert.rejects(()=>detail.default({params:bad}),/NOT_FOUND/);
 await assert.rejects(()=>detail.default({params:Promise.resolve({locale:'en',category:'anti-aging',device:'exosome'})}),/NOT_FOUND/);
 for(const locale of locales){const params=Promise.resolve({locale});assert.ok((await render(await filler.default({params}))).includes('<h1'));assert.match((await filler.generateMetadata({params})).title,/잠실|Jamsil|蚕室/);}
});
