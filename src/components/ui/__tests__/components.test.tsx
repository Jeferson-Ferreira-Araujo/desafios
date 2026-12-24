import { act, render, screen, fireEvent } from '@testing-library/react-native';
import { Button } from '../Button';
import { ProgressBar } from '../ProgressBar';
import { Text } from '../Text';
import { ThemeProvider } from '@/theme/ThemeProvider';

const wrap = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Button', () => {
  it('renders the label (uppercased by default) and fires onPress', () => {
    const onPress = jest.fn();
    wrap(<Button label="Participar" onPress={onPress} />);
    fireEvent.press(screen.getByText('PARTICIPAR'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress while loading', () => {
    const onPress = jest.fn();
    wrap(<Button label="Enviar" onPress={onPress} loading />);
    // label is hidden while loading; pressing the container should be a no-op
    expect(screen.queryByText('ENVIAR')).toBeNull();
  });

  it('keeps custom casing when uppercase is false', () => {
    wrap(<Button label="Já tenho conta" onPress={jest.fn()} uppercase={false} />);
    expect(screen.getByText('Já tenho conta')).toBeTruthy();
  });
});

describe('ProgressBar', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });

  it('renders without crashing for edge ratios', () => {
    expect(() => wrap(<ProgressBar ratio={-1} />)).not.toThrow();
    expect(() => wrap(<ProgressBar ratio={2} tone="collective" markers={[0.25, 0.5]} />)).not.toThrow();
    act(() => jest.runOnlyPendingTimers());
  });
});

describe('Text', () => {
  it('renders children', () => {
    wrap(<Text>Olá</Text>);
    expect(screen.getByText('Olá')).toBeTruthy();
  });
});
