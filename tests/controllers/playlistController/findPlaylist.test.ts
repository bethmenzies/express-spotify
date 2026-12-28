import { getAllPlaylists, findPlaylist } from '../../../src/controllers/playlistController'
import * as spotifyPlaylist from '../../../src/services/spotify/playlist'

jest.mock('../../../src/services/spotify/playlist')

const mockGetPlaylists = spotifyPlaylist.get_playlists as jest.Mock

const expectGetPlaylistsError = async (promise: Promise<unknown>) => {
  await expect(promise).rejects.toMatchObject({
    name: 'GetPlaylistsError',
    message: 'Get playlists call errored',
    error: expect.any(Error)
  })
}

describe('getAllPlaylists', () => {
  beforeEach(() => {
    mockGetPlaylists.mockClear()
  })
  it('should return error', async () => {
    mockGetPlaylists.mockRejectedValueOnce(new Error)
    await expectGetPlaylistsError(getAllPlaylists())
  })
  it('should return error on second call', async () => {
    mockGetPlaylists.mockResolvedValueOnce({ total: 1, items: [{ id: 'id' }] })
    mockGetPlaylists.mockRejectedValueOnce(new Error)
    await expectGetPlaylistsError(getAllPlaylists())
  })
  it('should return playlists and error if error after iteration', async () => {
    mockGetPlaylists.mockResolvedValueOnce({ total: 75, items: [{ id: 'id' }] })
    mockGetPlaylists.mockResolvedValueOnce({ total: 75, items: [{ id: 'id' }] })
    mockGetPlaylists.mockRejectedValueOnce(new Error)
    await expectGetPlaylistsError(getAllPlaylists())
  })
  it('should return playlist', async () => {
    mockGetPlaylists.mockResolvedValueOnce({ total: 1, items: [{ id: 'id' }] })
    mockGetPlaylists.mockResolvedValueOnce({ total: 1, items: [{ id: 'id' }] })

    const playlists = await getAllPlaylists()
    expect(Array.isArray(playlists)).toBe(true)
    expect(playlists.length).toBe(1)
  })
  it('should return all playlists over an iteration', async () => {
    mockGetPlaylists.mockResolvedValueOnce({ total: 75, items: [{ id: 'id1' }] })
    mockGetPlaylists.mockResolvedValueOnce({ total: 75, items: [{ id: 'id1' }] })
    mockGetPlaylists.mockResolvedValueOnce({ total: 75, items: [{ id: 'id2' }] })

    const playlists = await getAllPlaylists()
    expect(Array.isArray(playlists)).toBe(true)
    expect(playlists.length).toBe(2)
  })
})
describe('findPlaylist', () => {
  it('should find playlist', () => {
    const playlists = [{ id: 'id', name: 'playlistName' }]
    const result = findPlaylist('playlistName', playlists)
    expect(result).toStrictEqual({ id: 'id', name: 'playlistName' })
  })
  it('should not find playlist', () => {
    const playlists = [ { id: 'id', name: 'playlistName' }]
    const result = findPlaylist('notPlaylistName', playlists)
    expect(result).toBeUndefined()
  })
  it('should not find playlist when empty', () => {
    const result = findPlaylist('playlistName', [])
    expect(result).toBeUndefined()
  })
  it('should find playlist case insensitive', () => {
    const playlists = [ { id: 'id', name: 'pLaYlIsTnAmE' }]
    const result = findPlaylist('PlAyLiStNaMe', playlists)
    expect(result).toStrictEqual({ id: 'id', name: 'pLaYlIsTnAmE' })
  })
})