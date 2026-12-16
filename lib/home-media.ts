import type { AppLocale } from "@/i18n/routing";

export const HOME_MEDIA_VIDEO_IDS = ["3RQWpJn_xzA", "-VWnHz6Vw2E"] as const;

type MediaStory = { heading: string; description: string; source: string };
type MediaCopy = { director: string; korean: string; stories: readonly [MediaStory, MediaStory] };

export const HOME_MEDIA_COPY = {
  ko: {
    director: "선샤인의원 김병현 원장",
    korean: "한국어 영상",
    stories: [
      { heading: "진료실 밖의 이야기", description: "김병현 원장의 일상과 선샤인의 공간을\n조금 더 가까이 만나보세요.", source: "공식 YouTube 채널" },
      { heading: "방송과 대외활동", description: "얼굴 노화의 차이를 주제로\n방송에서 나눈 이야기를 소개합니다.", source: "한국경제TV · 몸쓸이야기 36회" },
    ],
  },
  en: {
    director: "Dr. Kim Byung-hyun · Sunshine Clinic",
    korean: "Video in Korean",
    stories: [
      { heading: "Life beyond the clinic", description: "A closer look at Dr. Kim’s everyday life\nand the spaces of Sunshine Clinic.", source: "Official YouTube channel" },
      { heading: "Media & public appearances", description: "A television conversation about\nhow facial aging differs from person to person.", source: "Korea Economic TV · Momsseul Iyagi, Ep. 36" },
    ],
  },
  ja: {
    director: "サンシャイン医院 キム・ビョンヒョン院長",
    korean: "韓国語の動画",
    stories: [
      { heading: "診療室の外の素顔", description: "キム院長の日常とサンシャインの空間を\n少し身近に感じていただける映像です。", source: "公式YouTubeチャンネル" },
      { heading: "メディア・対外活動", description: "顔のエイジングの個人差をテーマに\n番組でお話しした内容をご紹介します。", source: "韓国経済TV · モムスルイヤギ 第36回" },
    ],
  },
  zh: {
    director: "Sunshine诊所 金炳贤院长",
    korean: "韩语视频",
    stories: [
      { heading: "诊室之外的日常", description: "走近金院长的日常生活\n与Sunshine诊所的空间。", source: "官方YouTube频道" },
      { heading: "媒体与对外活动", description: "分享院长在节目中关于\n面部衰老个体差异的讨论。", source: "韩国经济TV · 身体的故事 第36期" },
    ],
  },
} as const satisfies Record<AppLocale, MediaCopy>;
