import { RequestParamError } from "../../../src/errors"
import { set_up_tracks_for_removal } from "../../../src/services/spotify/playlist"
import { TrackModel } from "../../../src/utils/typeUtils"
import Track from "../../../src/services/db/models/track"

jest.mock('../../../src/utils/constants', () => {
  return {
    SPOTIFY_URI_LIMIT: 2,
  }
})

const track1: TrackModel = new Track({ name: 'Track 1', album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track1', uri: 'track1', watchlist: false })
const track2: TrackModel = new Track({ name: 'Track 2', album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track2', uri: 'track2', watchlist: false })
const track3: TrackModel = new Track({ name: 'Track 3', album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' }, spotify_id: 'track3', uri: 'track3', watchlist: false })


describe('set_up_tracks_for_removal', () => {
  it('should return uris', () => {
    const uris = set_up_tracks_for_removal([track1, track2])
    expect(uris).toStrictEqual([[ { uri: 'track1' }, { uri: 'track2' } ]])
  })
  it('should return error when no uris', () => {
    const trackWithoutUri: TrackModel = new Track({
      name: 'Track without URI',
      album: { artist: { name: 'Artist 1', spotify_id: 'artist1', watchlist: false }, name: 'Album', spotify_id: 'album' },
      spotify_id: 'track-without-uri',
      watchlist: false
    })

    expect(() => set_up_tracks_for_removal([trackWithoutUri])).toThrow(RequestParamError)
  })
  it('should split array on uri limit', () => {
    const uris = set_up_tracks_for_removal([track1, track2, track3])
    expect(uris).toStrictEqual([[ { uri: 'track1' }, { uri: 'track2' } ], [ {uri: 'track3' } ]])
  })
})