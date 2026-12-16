import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './Button';

describe('Button', () => {
  it('exposes a button role and label, and fires onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Start focusing" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Start focusing' });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Nope" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Nope' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
