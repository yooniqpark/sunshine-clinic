/** Approved clinic interiors supplied by the clinic owner on 11 December 2026. */
export const CLINIC_CARE_SPACE_IMAGES = {
  vip: {
    src: "/clinic/vip-private-room-v1.webp",
    width: 1098,
    height: 1433,
    objectPosition: "50% 50%",
  },
  callBell: {
    src: "/clinic/patient-call-bell-v1.webp",
    width: 1088,
    height: 1445,
    // The landscape detail crop keeps the wall button and the bed in view.
    objectPosition: "50% 50%",
  },
  couple: {
    src: "/clinic/couple-treatment-room-v1.webp",
    width: 1448,
    height: 1086,
    objectPosition: "50% 50%",
  },
} as const;

/** Existing gallery order matches v2.about.spaces in each locale. */
export const CLINIC_EXISTING_SPACE_IMAGES = {
  lounge: { src: "/clinic/lounge.jpg", width: 2400, height: 1600, copyIndex: 0, objectPosition: "50% 50%" },
  corridor: { src: "/clinic/corridor.jpg", width: 1200, height: 1800, copyIndex: 1, objectPosition: "50% 50%" },
  treatment: { src: "/clinic/vip-corridor.jpg", width: 1800, height: 1200, copyIndex: 2, objectPosition: "50% 50%" },
  care: { src: "/clinic/care-room.jpg", width: 1200, height: 1800, copyIndex: 3, objectPosition: "50% 50%" },
  powder: { src: "/clinic/powder-room.jpg", width: 2400, height: 1600, copyIndex: 4, objectPosition: "50% 50%" },
} as const;

export type ClinicSpaceItemContent = { label: string; desc: string };

export type ClinicSpaceGalleryContent = {
  kicker: string;
  titleLead: string;
  titleAccent: string;
  description: string;
  spaces: ClinicSpaceItemContent[];
};

type CareSpaceCopy = {
  title: string;
  description: string;
  imageAlt: string;
};

export type ClinicCareSpacesContent = {
  kicker: string;
  title: string;
  description: string;
  vip: CareSpaceCopy & {
    features: { title: string; body: string }[];
  };
  callBell: CareSpaceCopy;
  couple: CareSpaceCopy;
};

type ClinicSpaceGalleryItem = {
  id: string;
  image: { src: string; objectPosition: string };
  title: string;
  description?: string;
  imageAlt: string;
  quality: 75 | 95;
};

export function getClinicSpaceGalleryItems(
  gallery: ClinicSpaceGalleryContent,
  content: ClinicCareSpacesContent,
): ClinicSpaceGalleryItem[] {
  if (gallery.spaces.length !== Object.keys(CLINIC_EXISTING_SPACE_IMAGES).length) {
    throw new Error("Clinic gallery requires all five localized existing space captions");
  }

  const existing = (key: keyof typeof CLINIC_EXISTING_SPACE_IMAGES): ClinicSpaceGalleryItem => {
    const image = CLINIC_EXISTING_SPACE_IMAGES[key];
    const copy = gallery.spaces[image.copyIndex];
    return { id: key, image, title: copy.desc, imageAlt: copy.desc, quality: 75 };
  };
  const care = (key: keyof typeof CLINIC_CARE_SPACE_IMAGES): ClinicSpaceGalleryItem => ({
    id: key,
    image: CLINIC_CARE_SPACE_IMAGES[key],
    title: content[key].title,
    description: key === "vip"
      ? content.vip.features.map(feature => feature.title).join(" · ")
      : content[key].description,
    imageAlt: content[key].imageAlt,
    quality: 95,
  });

  return [
    existing("lounge"), existing("corridor"), care("vip"), existing("care"),
    care("callBell"), existing("powder"), care("couple"), existing("treatment"),
  ];
}
