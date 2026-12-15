import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../Button';
import { Chip } from '../Chip';

describe('Button', () => {
  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<Button title="Publier" onPress={onPress} />);
    await fireEvent.press(screen.getByText('Publier'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire while loading or disabled', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<Button title="Envoyer" onPress={onPress} loading testID="btn" />);
    await fireEvent.press(screen.getByTestId('btn'));
    await rerender(<Button title="Envoyer" onPress={onPress} disabled testID="btn" />);
    await fireEvent.press(screen.getByTestId('btn'));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Chip', () => {
  it('exposes its selected state to screen readers', async () => {
    await render(<Chip label="Meublé" selected />);
    expect(screen.getByRole('button', { name: 'Meublé' })).toBeSelected();
  });
});
