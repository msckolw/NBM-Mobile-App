import {
  getDetailImageUrl,
  getFeedImageUrl,
  getFullImageUrl,
} from '../src/utils/imageUrl';

describe('imageUrl helpers', () => {
  const wikimediaUrl =
    'https://upload.wikimedia.org/wikipedia/commons/b/b2/United_States_Capitol_-_west_front.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original';
  const wikimediaThumb1280 =
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/United_States_Capitol_-_west_front.jpg/1280px-United_States_Capitol_-_west_front.jpg';

  it('uses a sized Wikimedia thumbnail for the detail screen instead of the full HD original', () => {
    expect(getDetailImageUrl({imageUrl: wikimediaUrl})).toBe(
      wikimediaThumb1280,
    );
  });

  it('prefers the main image URL over thumbnails for the detail screen', () => {
    expect(
      getDetailImageUrl({
        thumbnailUrl: 'https://cdn.example.com/thumb.jpg',
        imageUrl: wikimediaUrl,
      }),
    ).toBe(wikimediaThumb1280);
  });

  it('returns the original HD URL for getFullImageUrl and strips tracking params', () => {
    expect(getFullImageUrl({imageUrl: wikimediaUrl})).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/b/b2/United_States_Capitol_-_west_front.jpg',
    );
  });

  it('prefers a backend thumbnail for the feed when provided', () => {
    expect(
      getFeedImageUrl({
        thumbnailUrl: 'https://cdn.example.com/thumb.jpg',
        imageUrl: wikimediaUrl,
      }),
    ).toBe('https://cdn.example.com/thumb.jpg');
  });

  it('uses an allowed Wikimedia thumbnail width for the feed', () => {
    expect(getFeedImageUrl({imageUrl: wikimediaUrl})).toBe(
      wikimediaThumb1280,
    );
  });

  it('does not upscale small Wikimedia images', () => {
    expect(
      getFeedImageUrl({
        imageUrl: wikimediaUrl,
        imageMetadata: {width: 640},
      }),
    ).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/United_States_Capitol_-_west_front.jpg/640px-United_States_Capitol_-_west_front.jpg',
    );
  });

  it('ignores invalid image URLs', () => {
    expect(getDetailImageUrl({imageUrl: 'not-a-url'})).toBeUndefined();
    expect(getFullImageUrl({imageUrl: 'not-a-url'})).toBeUndefined();
    expect(getFeedImageUrl({imageUrl: null})).toBeUndefined();
  });
});
