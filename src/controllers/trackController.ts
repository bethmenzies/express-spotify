import Track from "../services/db/models/track"
import asyncHandler from "express-async-handler"
import { get_tracks_by_album } from '../services/spotify/track'
import { removeTracksFromPlaylist } from "../services/trackService"
import { increasePriority, decreasePriority, SPOTIFY_LIMIT } from "../utils/constants"
import { findTrackById, getAllTracks, getNumberOfTracksInDB, getNumberOfTracksToInclude } from "../services/db/tracks"
import { AlbumsTracksError, PlaylistTracksError } from "../errors"
import { SpotifyAlbum, SpotifyArtist, SpotifyTrack } from "../utils/typeUtils"

export const artistTracksByAlbum = async (albums: SpotifyAlbum[], artistNames: string[]): Promise<SpotifyTrack[]> => {
  const tracks: SpotifyTrack[] = []
  try {
    for (const album of albums) {
      const tracksResponse = await getAlbumTracks(album)

      for (const track of tracksResponse) {
        if (!artistNames.some(el => track.artists.map((artist: SpotifyArtist) => artist.name.toLowerCase()).includes(el.toLowerCase()))) {
          continue
        }

        let priority = 0
        if (album.album_type === "album") {
          priority++
        }
        if (album.album_type == "single") {
          priority--
        }
        if (increasePriority.some(str => album.name.toLowerCase().includes(str))) {
          priority++
        }
        if (decreasePriority.some(str => album.name.toLowerCase().includes(str))) {
          priority--
        }
        track.priority = priority

        const existingTrackIndex = tracks.findIndex(existingTrack => { 
          return existingTrack.name.toLowerCase() === track.name.toLowerCase() &&
          existingTrack.artists.length === track.artists.length &&
          existingTrack.artists[0].name === track.artists[0].name &&
          existingTrack.duration_ms === track.duration_ms
        })

        if (existingTrackIndex < 0) {
          tracks.push(track)
        } else if (tracks[existingTrackIndex].priority! <= track.priority) {
          tracks.splice(existingTrackIndex, 1)
          tracks.push(track)
        }
      }
    }
  } catch (error) {
    console.error(error)
    throw error
  }
  return tracks
}

export const getRecentTracks = async (albums: SpotifyAlbum[]): Promise<SpotifyTrack[]> => { 
  const recentTracks: SpotifyTrack[] = []

  try {
    for (const album of albums) {
      const tracksResponse = await getAlbumTracks(album)
      const filteredTracks = filterTracks(tracksResponse, album)
      const tracksWithAlbumArtists = setAlbumOnTracks(filteredTracks, album)
      recentTracks.push(...tracksWithAlbumArtists)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  } catch (error) {
    console.error(error)
    throw error
  }
  return recentTracks
}

export const getAlbumTracks = async (album: SpotifyAlbum): Promise<SpotifyTrack[]> => {
  const tracks: SpotifyTrack[] = []
  let body
  try {
    body = await get_tracks_by_album(album.id, 1, 0)
  } catch (error) {
    console.error(error)
    throw new AlbumsTracksError(album, error)
  }
  const total = body.total
  const iterations = Math.floor(total/SPOTIFY_LIMIT)
  for (let j = 0; j <= iterations; j++) {
    let body 
    try {
      body = await get_tracks_by_album(album.id, SPOTIFY_LIMIT, j*SPOTIFY_LIMIT)
    } catch (error) {
      console.error(error)
      throw new AlbumsTracksError(album, error)
    }
    tracks.push(...body.items)
  }
  return tracks
}

export const filterTracks = (tracks: SpotifyTrack[], album: SpotifyAlbum) => {
  return tracks.filter((track) => isTrackArtist(track, album))
}

export const isTrackArtist = (track: SpotifyTrack, album: SpotifyAlbum) => {
  return track.artists.map((artist: SpotifyArtist) => artist.name.toLowerCase()).includes(album.artist!.name.toLowerCase()) ||
    track.artists.map((relatedArtist: SpotifyArtist) => relatedArtist.name.toLowerCase()).includes(album.relatedArtist!.name.toLowerCase())
}

export const setAlbumOnTracks = (tracks: SpotifyTrack[], album: SpotifyAlbum) => {
  return tracks.map(track => { track.album = album; return track })
}

export const track_list = asyncHandler(async (req, res) => {
  const watchlist = req.query.watchlist
  let watchlistBool: boolean
  if (watchlist === "true") {
    watchlistBool = true
  } else {
    watchlistBool = false
  }
  
  const totalTracks = await getNumberOfTracksInDB(watchlistBool)
  const numPlaylistTracks = await getNumberOfTracksToInclude(watchlistBool)
  const allTracks = await getAllTracks(watchlistBool)

  res.render("tracks", { 
    title: "Tracks",
    total_track_count: totalTracks,
    playlist_track_count: numPlaylistTracks,
    track_list: allTracks,
    watchlist: watchlist
  })
})

export const track_delete_get = asyncHandler(async (req, res) => {
  const watchlist = req.query.watchlist
  const track = await Track.findById(req.params.id).exec()

  if (track === null) {
    res.redirect("/tracks?watchlist=" + watchlist)
  }

  res.render("track_delete", {
    title: "Delete Track",
    track: track,
    watchlist: watchlist
  })
})

export const track_delete_post = asyncHandler(async (req, res) => {
  const watchlist = req.query.watchlist
  const track = await findTrackById(req.body.trackid)
  let playlistId
  if (watchlist === 'true') {
    playlistId = process.env.WATCHLIST_PLAYLIST_ID
  } else {
    playlistId = process.env.PLAYLIST_ID
  }
  if (playlistId) {
    try {
      await removeTracksFromPlaylist([track!], playlistId)
      await Track.findByIdAndUpdate(req.body.trackid, { to_include: false, playlist_position: -1 }).exec()
      res.redirect("/tracks?watchlist=" + watchlist)
    } catch (error) {
      if (error instanceof PlaylistTracksError) {
        res.render("error", {
          title: "Error!",
          message: error.message,
          error: error.error,
          resolution: `Please try to delete ${track!.name} again.`
        })
        return
      }
    }
  } else {
    await Track.findByIdAndUpdate(req.body.trackid, { to_include: false, playlist_position: -1 }).exec()
    res.redirect("/tracks?watchlist=" + watchlist)
  }
})