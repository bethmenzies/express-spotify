import { get_tracks_by_album } from "../../../src/services/spotify/track"
import * as callSpotify from "../../../src/services/spotify/common"

jest.mock('../../../src/services/spotify/common')

const mockCallSpotify = callSpotify.call_spotify as jest.Mock

const options = {
  hostname: 'api.spotify.com',
  path: `/v1/albums/albumId/tracks?limit=1&offset=0`,
  method: 'GET',
  headers: {
    Authorization: 'Bearer undefined'
  },
  json: true
}

describe('get_tracks_by_album', () => {
  beforeEach(() => {
    mockCallSpotify.mockClear()
  })
  it('should return call_spotify response', async () => {
    mockCallSpotify.mockResolvedValueOnce({ success: true })
    const response = await get_tracks_by_album('albumId', 1, 0)
    expect(response).toStrictEqual({success: true})
  })
  it('should set path in call_spotify options', async () => {
    mockCallSpotify.mockResolvedValueOnce({ success: true })
    await get_tracks_by_album('albumId', 1, 0)
    expect(mockCallSpotify).toHaveBeenCalledTimes(1)
    expect(mockCallSpotify).toHaveBeenCalledWith(options, undefined)
  })
  it('should error when no album id', async () => {
    await expect(get_tracks_by_album('', 1, 0)).rejects.toThrow(
      "Get Album Tracks call cannot be made due to 'albumId' with value: "
    )
    expect(mockCallSpotify).not.toHaveBeenCalled()
  })
  it('should error when limit is negative', async () => {
    await expect(get_tracks_by_album('albumId', -1, 0)).rejects.toThrow(
      "Get Album Tracks call cannot be made due to 'limit' with value: -1"
    )
    expect(mockCallSpotify).not.toHaveBeenCalled()
  })
  it('should error when limit is zero', async () => {
    await expect(get_tracks_by_album('albumId', 0, 0)).rejects.toThrow(
      "Get Album Tracks call cannot be made due to 'limit' with value: 0"
    )
    expect(mockCallSpotify).not.toHaveBeenCalled()
  })
  it('should error when limit is too big', async () => {
    await expect(get_tracks_by_album('artistId', 123, 0)).rejects.toThrow(
      "Get Album Tracks call cannot be made due to 'limit' with value: 123"
    )
    expect(mockCallSpotify).not.toHaveBeenCalled()
  })
  it('should error when offset is negative', async () => {
    await expect(get_tracks_by_album('artistId', 1, -1)).rejects.toThrow(
      "Get Album Tracks call cannot be made due to 'offset' with value: -1"
    )
    expect(mockCallSpotify).not.toHaveBeenCalled()
  })
  it('should error when call_spotify errors', async () => {
    const error = new Error('Spotify request failed')
    mockCallSpotify.mockRejectedValueOnce(error)
    await expect(get_tracks_by_album('albumId', 1, 0)).rejects.toBe(error)
  })
})