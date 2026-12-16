import type { ImageSource } from 'expo-image';

/** Painted art, rendered from the approved illustrations at 2x. */
export const art = {
  island: require('../../../../assets/art/island.png') as ImageSource,
  waves: require('../../../../assets/art/waves.png') as ImageSource,
  ship: [
    require('../../../../assets/art/ship-0.png'),
    require('../../../../assets/art/ship-1.png'),
    require('../../../../assets/art/ship-2.png'),
    require('../../../../assets/art/ship-3.png'),
    require('../../../../assets/art/ship-4.png'),
    require('../../../../assets/art/ship-5.png'),
    require('../../../../assets/art/ship-6.png'),
  ] as ImageSource[],
  pip: [
    require('../../../../assets/art/pip-0.png'),
    require('../../../../assets/art/pip-1.png'),
    require('../../../../assets/art/pip-2.png'),
    require('../../../../assets/art/pip-3.png'),
  ] as ImageSource[],
  house: {
    base: require('../../../../assets/art/house-base.png') as ImageSource,
    kitchen: require('../../../../assets/art/house-shade-kitchen.png') as ImageSource,
    library: require('../../../../assets/art/house-shade-library.png') as ImageSource,
  },
  pipStern: require('../../../../assets/art/pip-stern.png') as ImageSource,
};
export const ART_SIZE = {
  island: { w: 983, h: 594 },
  ship: { w: 662, h: 444 },
  pip: { w: 281, h: 294 },
  house: { w: 820, h: 700 },
};
