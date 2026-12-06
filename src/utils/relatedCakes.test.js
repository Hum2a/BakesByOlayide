const mockGetDocs = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => 'cakes-collection'),
  query: jest.fn((...parts) => parts),
  where: jest.fn((...parts) => parts),
  limit: jest.fn((value) => value),
  getDocs: (...args) => mockGetDocs(...args),
}));

jest.mock('../firebase/firebase', () => ({ db: { name: 'db' } }));

const { fetchRelatedCakes } = require('./relatedCakes');

describe('fetchRelatedCakes', () => {
  beforeEach(() => {
    mockGetDocs.mockReset();
  });

  it('does not query when the category is missing', async () => {
    await expect(fetchRelatedCakes('', 'cake-1')).resolves.toEqual([]);
    expect(mockGetDocs).not.toHaveBeenCalled();
  });

  it('drops the current product and keeps at most the requested count', async () => {
    mockGetDocs.mockResolvedValue({
      docs: [
        { id: 'a', data: () => ({ name: 'A' }) },
        { id: 'current', data: () => ({ name: 'Current' }) },
        { id: 'b', data: () => ({ name: 'B' }) },
        { id: 'c', data: () => ({ name: 'C' }) },
      ],
    });
    const cakes = await fetchRelatedCakes('Cakes', 'current', 2);
    expect(cakes).toEqual([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ]);
  });

  it('returns an empty list when Firestore fails', async () => {
    mockGetDocs.mockRejectedValue(new Error('index missing'));
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(fetchRelatedCakes('Cookies', 'x')).resolves.toEqual([]);
    error.mockRestore();
  });
});
