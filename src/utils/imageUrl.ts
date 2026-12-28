export type ArticleImageSource = {
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  thumbnail?: string | null;
  smallImageUrl?: string | null;
  imageUrlSmall?: string | null;
  hdImageUrl?: string | null;
  imageUrlHd?: string | null;
  hdImage?: string | null;
  originalImageUrl?: string | null;
  image?: string | null;
  featuredImage?: string | null;
  imageMetadata?: {
    width?: number;
    height?: number;
  } | null;
};

const isUsableUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') {
    return false;
  }

  return /^https?:\/\/\S+$/i.test(value.trim());
};

const cleanUrl = (value: string): string => {
  const trimmed = value.trim();
  const [withoutHash] = trimmed.split('#');
  const [base, query = ''] = withoutHash.split('?');

  if (!query) {
    return base;
  }

  const keptParams = query.split('&').filter(param => {
    const key = param.split('=')[0] ?? '';
    return !/^utm_/i.test(key);
  });

  return keptParams.length > 0 ? `${base}?${keptParams.join('&')}` : base;
};

const WIKIMEDIA_ORIGINAL_PATTERN =
  /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([^/]+\/[^/]+\/([^/?]+\.(?:jpg|jpeg|png|webp)))$/i;

// Wikimedia only permits a fixed set of thumbnail widths. Arbitrary sizes such
// as 1024px return HTTP 400, so request the closest approved size instead.
const WIKIMEDIA_THUMB_WIDTHS = [320, 640, 800, 1280, 1920, 2560] as const;

const getWikimediaThumbWidth = (
  requestedWidth: number,
  originalWidth?: number,
): number | undefined => {
  const maxWidth =
    originalWidth && originalWidth > 0
      ? Math.min(requestedWidth, originalWidth)
      : requestedWidth;

  const widths = WIKIMEDIA_THUMB_WIDTHS.filter(width => width <= maxWidth);
  return widths.length > 0 ? widths[widths.length - 1] : undefined;
};

const toWikimediaThumbnail = (
  url: string,
  requestedWidth: number,
  originalWidth?: number,
): string => {
  const match = url.match(WIKIMEDIA_ORIGINAL_PATTERN);

  if (!match) {
    return url;
  }

  const width = getWikimediaThumbWidth(requestedWidth, originalWidth);

  if (!width) {
    return url;
  }

  const [, relativePath, fileName] = match;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${relativePath}/${width}px-${fileName}`;
};

const pickFirstUrl = (
  article: ArticleImageSource | null | undefined,
  fields: ReadonlyArray<keyof ArticleImageSource>,
): string | undefined => {
  if (!article) {
    return undefined;
  }

  for (const field of fields) {
    const value = article[field];

    if (isUsableUrl(value)) {
      return cleanUrl(value);
    }
  }

  return undefined;
};

const DETAIL_IMAGE_FIELDS: ReadonlyArray<keyof ArticleImageSource> = [
  'hdImageUrl',
  'imageUrlHd',
  'hdImage',
  'originalImageUrl',
  'imageUrl',
  'image',
  'featuredImage',
  'thumbnailUrl',
  'thumbnail',
  'smallImageUrl',
  'imageUrlSmall',
];

const FEED_IMAGE_FIELDS: ReadonlyArray<keyof ArticleImageSource> = [
  'thumbnailUrl',
  'thumbnail',
  'smallImageUrl',
  'imageUrlSmall',
  'imageUrl',
  'hdImageUrl',
  'imageUrlHd',
  'hdImage',
  'originalImageUrl',
  'image',
  'featuredImage',
];

export const getFullImageUrl = (
  article?: ArticleImageSource | null,
): string | undefined => pickFirstUrl(article, DETAIL_IMAGE_FIELDS);

export const getDetailImageUrl = (
  article?: ArticleImageSource | null,
  width = 1280,
): string | undefined => {
  const url = pickFirstUrl(article, DETAIL_IMAGE_FIELDS);

  return url
    ? toWikimediaThumbnail(url, width, article?.imageMetadata?.width)
    : undefined;
};

export const getFeedImageUrl = (
  article?: ArticleImageSource | null,
  width = 1280,
): string | undefined => {
  const url = pickFirstUrl(article, FEED_IMAGE_FIELDS);

  return url
    ? toWikimediaThumbnail(url, width, article?.imageMetadata?.width)
    : undefined;
};
