import { getRecentTracks, getAlbumTracks, isTrackArtist, filterTracks, setAlbumOnTracks } from '../../../src/controllers/trackController'
import * as spotifyTrack from '../../../src/services/spotify/track'
import { SpotifyTrack } from "../../../src/utils/typeUtils"

jest.mock('../../../src/services/spotify/track')

const mockGetTracksByAlbum = spotifyTrack.get_tracks_by_album as jest.Mock

const album = { name: 'Album 1', id: 'album1', artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, relatedArtist: { name: '', spotify_id: '' }, release_date: '2026-01-01', artists: [] }
const albumWithRelatedArtist = { name: 'Album 2', id: 'album2', artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false}, relatedArtist: { name: 'Artist 2', spotify_id: 'artist2' }, release_date: '2026-01-01', artists: [] }

const expectAlbumsTracksError = async (promise: Promise<unknown>) => {
  await expect(promise).rejects.toMatchObject({
    name: 'AlbumsTracksError',
    message: 'Tracks by album call errored at album: Album 1 of artist: Artist 1',
    error: expect.any(Error)
  })
}

describe('get tracks', () => {
  beforeEach(() => {
    mockGetTracksByAlbum.mockClear()
  })
  describe('getRecentTracks', () => {
    it('should return error', async () => {
      mockGetTracksByAlbum.mockRejectedValueOnce(new Error)
      await expectAlbumsTracksError(getRecentTracks([album]))
    })
    it('should handle error on second call gracefully', async () => {
      mockGetTracksByAlbum.mockResolvedValueOnce({ total: 1 })
      mockGetTracksByAlbum.mockRejectedValueOnce(new Error)
      await expectAlbumsTracksError(getRecentTracks([album]))
    })
    it('should return track and error when iteration required but error returned', async () => {
      mockGetTracksByAlbum
        .mockResolvedValueOnce({ total: 75, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }] })
        .mockResolvedValueOnce({ total: 75, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }] })
        .mockRejectedValueOnce(new Error)
      await expectAlbumsTracksError(getRecentTracks([album]))
    })
    it('should return tracks when no error', async () => {
      mockGetTracksByAlbum
        .mockResolvedValueOnce({ total: 2, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }] })
        .mockResolvedValueOnce({ total: 2, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }, { uri: 'track2', artists: [{ name: 'Artist 1' }] }] })
      
      const recentTracks = await getRecentTracks([album])

      expect(Array.isArray(recentTracks)).toBe(true)
      expect(recentTracks.length).toBe(2)
      verifySetTrack(recentTracks[0])
    })
    it('should filter track without album artist', async () => {
      mockGetTracksByAlbum
        .mockResolvedValueOnce({ total: 2, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }] })
        .mockResolvedValueOnce({ total: 2, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }, { uri: 'track2', artists: [{ name: 'Artist 2' }] }] })
      
      const recentTracks = await getRecentTracks([album])

      expect(Array.isArray(recentTracks)).toBe(true)
      expect(recentTracks.length).toBe(1)
      verifySetTrack(recentTracks[0])
    })
    it('should not filter tracks with matching related artist', async () => {
      mockGetTracksByAlbum
        .mockResolvedValueOnce({ total: 4, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }] })
        .mockResolvedValueOnce({ total: 4, items: [{ uri: 'track1', artists: [{ name: 'Artist 1' }] }, { uri: 'track2', artists: [{ name: 'Artist 2' }] }, { uri: 'track3', artists: [{ name: 'Artist 1'}, { name: 'Artist 2' }] }, { uri: 'track4', artists: [{ name: 'Artist 3' }] }] })
      
      const recentTracks = await getRecentTracks([albumWithRelatedArtist])

      expect(Array.isArray(recentTracks)).toBe(true)
      expect(recentTracks.length).toBe(3)
      verifySetTrackWithRelatedArtist(recentTracks[0])
    })
  })
  describe('getAlbumTracks', () => {
    it('should handle error gracefully', async () => {
      mockGetTracksByAlbum.mockRejectedValueOnce(new Error)
      await expectAlbumsTracksError(getAlbumTracks(album))
    })
    it('should handle error on second call gracefully', async () => {
      mockGetTracksByAlbum.mockResolvedValueOnce({ total: 1 })
      mockGetTracksByAlbum.mockRejectedValueOnce(new Error)
      await expectAlbumsTracksError(getAlbumTracks(album))
    })
    it('should return both tracks and error when iteration required but error returned', async () => {
      mockGetTracksByAlbum
        .mockResolvedValueOnce({ total: 75, items: [ { uri: 'track1', artists: [{ name: 'Artist 1' }] } ] })
        .mockResolvedValueOnce({ total: 75, items: [ { uri: 'track1', artists: [{ name: 'Artist 1' }] } ] })
        .mockRejectedValueOnce(new Error)
      await expectAlbumsTracksError(getAlbumTracks(album))
    })
  })
  describe('isTrackArtist', () => {
    it('returns true when only track artist is album artist', () => {
      const track = { artists: [{ name: 'Artist 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(true)
    })
    it('returns true when track artists does contain album artist', () => {
      const track = { artists: [{ name: 'Artist 1' }, { name: 'Artist 2' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 2', spotify_id: 'artist2', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(true)
    })
    it('returns true when only track artist is album related artist', () => {
      const track = { artists: [{ name: 'Related Artist 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false}, relatedArtist: { name: 'Related Artist 1', spotify_id: 'relatedArtist1', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(true)
    })
    it('returns true when track artists does contain album related artist', () => {
      const track = { artists: [{ name: 'Related Artist 1' }, { name: 'Related Artist 2' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, relatedArtist: { name: 'Related Artist 2', spotify_id: 'relatedArtist2', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(true)
    })
    it('returns false when only track artist does not match album artist', () => {
      const track = { artists: [{ name: 'Artist 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 2', spotify_id: 'artist2', watchlist: false }, relatedArtist: { name: '', spotify_id: '', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(false)
    })
    it('returns false when only track artist does not match album artist or related artist', () => {
      const track = { artists: [{ name: 'Artist 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 2', spotify_id: 'artist2', watchlist: false }, relatedArtist: { name: 'Artist 3', spotify_id: 'artist3', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(false)
    })
    it('returns false when track artists does not contain album artist', () => {
      const track = { artists: [{ name: 'Artist 1' }, { name: 'Artist 2' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 3', spotify_id: 'artist3', watchlist: false }, relatedArtist: { name: '', spotify_id: '', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(false)
    })
    it('returns false when track artists does not contain album artist or related artist', () => {
      const track = { artists: [{ name: 'Artist 1' }, { name: 'Artist 2' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 3', spotify_id: 'artist3', watchlist: false}, relatedArtist: { name: 'Artist 4', spotify_id: 'artist4', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(false)
    })
    it('returns true - case insensitive album artist', () => {
      const track = { artists: [{ name: 'aRtIsT 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'ArTiSt 1', spotify_id: 'artist1', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(true)
    })
    it('returns true - case insensitive album related artist', () => {
      const track = { artists: [{ name: 'rElAtEd ArTiSt 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, relatedArtist: { name: 'ReLaTeD aRtIsT 1', spotify_id: 'relatedArtist1', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(true)
    })
    it('returns false when album related artist is empty and no artist match', () => {
      const track = { artists: [{ name: 'Artist 1' }], uri: 'track', name: 'Track' }
      const album = { artist: { name: 'Artist 2', spotify_id: 'artist2', watchlist: false }, relatedArtist: { name: '', spotify_id: '', watchlist: false }, id: 'album', name: 'Album', release_date: '2026-01-01', artists: [] }

      expect(isTrackArtist(track, album)).toBe(false)
    })
  })
  describe('filterTracks', () => {
    it('should not filter out tracks that match the given artist', async () => {
      const tracks = [
        { uri: 'track1', name: 'Track 1', artists: [{ name: 'Artist 1'}] }
      ]
      const filtered = filterTracks(tracks, album)
      expect(filtered.length).toBe(1)
    })
    it('should filter out tracks that do not match the given artist', async () => {
      const tracks = [
        { uri: 'track1', name: 'Track 1', artists: [{ name: 'Artist 2' }] }
      ]
      const filtered = filterTracks(tracks, album)
      expect(filtered.length).toBe(0)
    })
  })
  describe('setAlbumOnTracks', () => {
    it('should set fields on each track', () => {
      const tracks = [
        { uri: 'track1', name: 'Track 1', artists: [{ name: 'Artist 1'}] },
        { uri: 'track2', name: 'Track 2', artists: [{ name: 'Artist 1'}] }
      ] 
      const setTracks = setAlbumOnTracks(tracks, album)
      verifySetTrack(setTracks[0])
      verifySetTrack(setTracks[1])
    })
  })
})

const verifySetTrack = (track: SpotifyTrack) => {
  expect(track).toHaveProperty('album')
  expect(track.album).toHaveProperty('id')
  expect(track.album!.id).toBe('album1')
  expect(track.album).toHaveProperty('artist')
  expect(track.album!.artist).toHaveProperty('name')
  expect(track.album!.artist!.name).toBe('Artist 1')
  expect(track.album!.artist).toHaveProperty('spotify_id')
  expect(track.album!.artist!.spotify_id).toBe('artist1')
  expect(track.album!.artist).toHaveProperty('watchlist')
  expect(track.album!.artist!.watchlist).toBe(false)
  expect(track.album).toHaveProperty('relatedArtist')
  expect(track.album!.relatedArtist).toHaveProperty('name')
  expect(track.album!.relatedArtist!.name).toBe('')
  expect(track.album!.relatedArtist).toHaveProperty('spotify_id')
  expect(track.album!.relatedArtist!.spotify_id).toBe('')
}

const verifySetTrackWithRelatedArtist = (track: SpotifyTrack) => {
  expect(track).toHaveProperty('album')
  expect(track.album).toHaveProperty('id')
  expect(track.album!.id).toBe('album2')
  expect(track.album).toHaveProperty('artist')
  expect(track.album!.artist).toHaveProperty('name')
  expect(track.album!.artist!.name).toBe('Artist 1')
  expect(track.album!.artist).toHaveProperty('spotify_id')
  expect(track.album!.artist!.spotify_id).toBe('artist1')
  expect(track.album!.artist).toHaveProperty('watchlist')
  expect(track.album!.artist!.watchlist).toBe(false)
  expect(track.album).toHaveProperty('relatedArtist')
  expect(track.album!.relatedArtist).toHaveProperty('name')
  expect(track.album!.relatedArtist!.name).toBe('Artist 2')
  expect(track.album!.relatedArtist).toHaveProperty('spotify_id')
  expect(track.album!.relatedArtist!.spotify_id).toBe('artist2')
}