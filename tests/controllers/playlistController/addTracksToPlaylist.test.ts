import { addTracksOneByOneToPlaylist, addAllTracksToPlaylist, addTracksToArtistPlaylists } from '../../../src/controllers/playlistController'
import * as spotifyPlaylist from '../../../src/services/spotify/playlist'
import { TrackModel } from '../../../src/utils/typeUtils'
import Track from '../../../src/services/db/models/track'

jest.mock('../../../src/utils/constants', () => {
  return {
    SPOTIFY_URI_LIMIT: 2,
    SPOTIFY_LIMIT: 50
  }
})

jest.mock('../../../src/services/spotify/playlist')

const mockCallAddTracksToPlaylist = spotifyPlaylist.call_add_tracks_to_playlist as jest.Mock
const mockGetPlaylists = spotifyPlaylist.get_playlists as jest.Mock

const track1: TrackModel = new Track({ name: 'Track 1', album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track1', uri: 'track1', watchlist: false })
const track2: TrackModel = new Track({ name: 'Track 2', album: { artist: { name: 'Artist 2', spotify_id: 'artist2', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track2', uri: 'track2', watchlist: false })
const track3: TrackModel = new Track({ name: 'Track 3', album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track3', uri: 'track3', watchlist: false, playlist_position: 101 })
const track4: TrackModel = new Track({ name: 'Track 4', album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track4', uri: 'track4', watchlist: false, playlist_position: 202 })

const expectPlaylistTrackError = async (promise: Promise<unknown>, message: string) => {
  await expect(promise).rejects.toMatchObject({
    name: 'PlaylistTrackError',
    message,
    error: expect.any(Error)
  })
}

const expectPlaylistTracksError = async (promise: Promise<unknown>) => {
  await expect(promise).rejects.toMatchObject({
    name: 'PlaylistTracksError',
    message: 'Playlist call errored adding tracks',
    error: expect.any(Error)
  })
}

describe('addTracksOneByOneToPlaylist', () => {
  beforeEach(() => {
    mockCallAddTracksToPlaylist.mockClear()
  })
  it('should return error response', async () => {
    mockCallAddTracksToPlaylist.mockRejectedValueOnce(new Error)
    await expectPlaylistTrackError(
      addTracksOneByOneToPlaylist('id', [track1]),
      'Playlist call errored adding track: Track 1 of artist: Artist 1'
    )
  })
  it('should return error response after successful call', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    mockCallAddTracksToPlaylist.mockRejectedValueOnce(new Error)
    await expectPlaylistTrackError(
      addTracksOneByOneToPlaylist('id', [track1, track2]),
      'Playlist call errored adding track: Track 2 of artist: Artist 2'
    )
  })
  it('should not return error when no error returned', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    await expect(addTracksOneByOneToPlaylist('id', [track1])).resolves.toBeUndefined()
  })
  it('should return success when no tracks', async () => {
    await expect(addTracksOneByOneToPlaylist('id', [])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(0)
  })
  it('should make the request body when track has uri', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    await expect(addTracksOneByOneToPlaylist('id', [track1])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(1)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track1'], undefined)
  })
  it('should make the request body when track has fields', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    await expect(addTracksOneByOneToPlaylist('id', [track3])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(1)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track3'], 101)
  })
  it('should add tracks one by one', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValue('snapshotId')
    await expect(addTracksOneByOneToPlaylist('id', [track3, track4])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(2)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track3'], 101)
    expect(mockCallAddTracksToPlaylist).toHaveBeenLastCalledWith('id', ['track4'], 202)
  })
})
describe('addAllTracksToPlaylist', () => {
  beforeEach(() => {
    mockCallAddTracksToPlaylist.mockClear()
  })
  it('should return error response', async () => {
    mockCallAddTracksToPlaylist.mockRejectedValueOnce(new Error)
    await expectPlaylistTracksError(addAllTracksToPlaylist('id', [track1, track2]))
  })
  it('should return error response after successful call', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    mockCallAddTracksToPlaylist.mockRejectedValueOnce(new Error)
    await expectPlaylistTracksError(addAllTracksToPlaylist('id', [track1, track2, track3]))
  })
  it('should not return error when no error returned', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    await expect(addAllTracksToPlaylist('id', [track1])).resolves.toBeUndefined()
  })
  it('should return success when no tracks', async () => {
    await expect(addAllTracksToPlaylist('id', [])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(0)
  })
  it('should make the request body when track has uri', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValueOnce('snapshotId')
    await expect(addAllTracksToPlaylist('id', [track1])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(1)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track1'], undefined)
  })
  it('should add all tracks', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValue('snapshotId')
    await expect(addAllTracksToPlaylist('id', [track1, track2])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(1)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track1', 'track2'], undefined)
  })
  it('should add all tracks with limit', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValue('snapshotId')
    await expect(addAllTracksToPlaylist('id', [track1, track2, track3])).resolves.toBeUndefined()
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(2)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track1', 'track2'], undefined)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledWith('id', ['track3'], undefined)
  })
})
describe('addTracksToArtistPlaylists', () => {
  beforeEach(() => {
    mockCallAddTracksToPlaylist.mockClear()
  })
  it('should add tracks', async () => {
    mockCallAddTracksToPlaylist.mockResolvedValue('snapshotId')
    mockGetPlaylists.mockResolvedValue({ total: 1, items: [{ name: 'Artist 1' }] })
    await addTracksToArtistPlaylists([track1, track2, track3])
    expect(mockGetPlaylists).toHaveBeenCalledTimes(2)
    expect(mockCallAddTracksToPlaylist).toHaveBeenCalledTimes(1)
  })
  // TODO add more tests
})