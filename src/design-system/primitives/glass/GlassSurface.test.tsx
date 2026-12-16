import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GlassSurface } from './GlassSurface';

describe('GlassSurface', () => {
  it.each(['blur', 'tint', 'opaque'] as const)('renders children in %s mode', async (mode) => {
    await render(
      <GlassSurface forceMode={mode}>
        <Text>inside</Text>
      </GlassSurface>,
    );
    expect(screen.getByText('inside')).toBeTruthy();
  });
});
