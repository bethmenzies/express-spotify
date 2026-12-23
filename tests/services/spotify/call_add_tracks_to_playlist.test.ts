import { call_add_tracks_to_playlist } from '../../../src/services/spotify/playlist'
import * as callSpotify from '../../../src/services/spotify/common'

jest.mock('../../../src/services/spotify/common')

const mockCallSpotify = callSpotify.call_spotify as jest.Mock

const options = {
  hostname: 'api.spotify.com',
  path: `/v1/playlists/playlistId/items`,
  method: 'POST',
  headers: {
    Authorization: 'Bearer undefined'
  },
  json: true
}

const body = JSON.stringify({
  "uris": ['uri'],
  "position": 0
})

describe('call_add_tracks_to_playlist', () => {
  beforeEach(() => {
    mockCallSpotify.mockClear()
  })
  it('should return call_spotify response', async () => {
    mockCallSpotify.mockResolvedValueOnce({ success: true })
    const response = await call_add_tracks_to_playlist('playlistId', ['uri'], 0)
    expect(response).toStrictEqual({ success: true })
  })
  it('should call with options and body', async () => {
    mockCallSpotify.mockResolvedValueOnce({ success: true })
    await call_add_tracks_to_playlist('playlistId', ['uri'], 0)
    expect(mockCallSpotify).toHaveBeenCalledTimes(1)
    expect(mockCallSpotify).toHaveBeenCalledWith(options, body)
  })
  it('should return error when no playlistId', async () => {
    await expect(call_add_tracks_to_playlist('', ['uri'], 0)).rejects.toThrow(
      "Add Items to Playlist call cannot be made due to 'playlistId' with value: "
    )
    expect(mockCallSpotify).not.toHaveBeenCalled()
  })
  it('should return error when call_spotify errored', async () => {
    const error = new Error('Spotify request failed')
    mockCallSpotify.mockRejectedValueOnce(error)
    await expect(call_add_tracks_to_playlist('playlistId', ['uri'], 0)).rejects.toBe(error)
  })
})