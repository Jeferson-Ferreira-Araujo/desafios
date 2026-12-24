import { useNotifications } from '../notifications';

beforeEach(() => useNotifications.setState({ items: [] }));

describe('notifications store', () => {
  it('push prepends and marks unread', () => {
    useNotifications.getState().push({ title: 'A', body: 'a' });
    useNotifications.getState().push({ title: 'B', body: 'b', route: '/x' });
    const { items } = useNotifications.getState();
    expect(items.map((n) => n.title)).toEqual(['B', 'A']);
    expect(items.every((n) => n.read === false)).toBe(true);
    expect(items[0].route).toBe('/x');
  });

  it('caps the list at 50', () => {
    for (let i = 0; i < 60; i++) useNotifications.getState().push({ title: `n${i}`, body: 'x' });
    expect(useNotifications.getState().items).toHaveLength(50);
    expect(useNotifications.getState().items[0].title).toBe('n59');
  });

  it('unreadCount and markAllRead', () => {
    useNotifications.getState().push({ title: 'A', body: 'a' });
    useNotifications.getState().push({ title: 'B', body: 'b' });
    expect(useNotifications.getState().unreadCount()).toBe(2);
    useNotifications.getState().markAllRead();
    expect(useNotifications.getState().unreadCount()).toBe(0);
  });

  it('clear empties the list', () => {
    useNotifications.getState().push({ title: 'A', body: 'a' });
    useNotifications.getState().clear();
    expect(useNotifications.getState().items).toHaveLength(0);
  });
});
