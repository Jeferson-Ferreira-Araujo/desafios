import { useSession } from '../session';
import { levelFor } from '@/lib/gamification';

beforeEach(() => {
  useSession.setState({
    profile: null,
    onboardingComplete: false,
    userId: null,
    authKind: 'none',
    authBusy: false,
  });
});

describe('completeOnboarding (local mode)', () => {
  it('creates a profile and marks onboarding done', async () => {
    await useSession.getState().completeOnboarding({
      displayName: 'Jeferson Araujo',
      interests: ['saude', 'aprendizado'],
      avatarEmoji: '🧔',
    });
    const s = useSession.getState();
    expect(s.onboardingComplete).toBe(true);
    expect(s.profile).toMatchObject({
      displayName: 'Jeferson Araujo',
      handle: 'jefersonaraujo',
      avatarEmoji: '🧔',
      interests: ['saude', 'aprendizado'],
      points: 0,
    });
  });

  it('falls back to a safe handle/name when the input is blank', async () => {
    await useSession.getState().completeOnboarding({ displayName: '  ', interests: [], avatarEmoji: '🦊' });
    expect(useSession.getState().profile).toMatchObject({ displayName: 'Você', handle: 'voce' });
  });
});

describe('profile mutators', () => {
  beforeEach(async () => {
    await useSession.getState().completeOnboarding({ displayName: 'Eu', interests: [], avatarEmoji: '🙂' });
  });

  it('awardPoints accumulates and feeds levelFor', () => {
    useSession.getState().awardPoints(120);
    useSession.getState().awardPoints(200);
    const p = useSession.getState().profile!;
    expect(p.points).toBe(320);
    expect(levelFor(p.points).level).toBe(3);
  });

  it('addToTotals accumulates per unit', () => {
    useSession.getState().addToTotals('página', 10);
    useSession.getState().addToTotals('página', 15);
    useSession.getState().addToTotals('km', 3);
    expect(useSession.getState().profile!.totals).toEqual({ 'página': 25, km: 3 });
  });

  it('incrementCategory counts participation per category', () => {
    useSession.getState().incrementCategory('saude');
    useSession.getState().incrementCategory('saude');
    expect(useSession.getState().profile!.categoryCounts.saude).toBe(2);
  });

  it('toggleInterest adds and removes', () => {
    useSession.getState().toggleInterest('financas');
    expect(useSession.getState().profile!.interests).toContain('financas');
    useSession.getState().toggleInterest('financas');
    expect(useSession.getState().profile!.interests).not.toContain('financas');
  });

  it('mutators are no-ops without a profile', () => {
    useSession.setState({ profile: null });
    expect(() => useSession.getState().awardPoints(10)).not.toThrow();
    expect(useSession.getState().profile).toBeNull();
  });
});
