import { addAllAPITracksToPlaylist } from "./playlistController"
import asyncHandler from "express-async-handler"
import { getArtistAndRelatedAlbums } from './albumController'
import { artistTracksByAlbum } from './trackController'
import { runForLatestTracks } from "../services/runService"
import { create_playlist } from "../services/spotify/playlist"
import { AlbumsTracksError, ArtistsAlbumsError, CreatePlaylistError, PlaylistTracksError } from "../errors"
import { ArtistModel, SpotifyAlbum, SpotifyTrack } from "../utils/typeUtils"

export const run = asyncHandler(async (req, res) => {
  const watchlist = req.query.watchlist
  if (watchlist === "true") {
    const toRenderWatchlist = await runForLatestTracks(true)
    const toRender = {
      title: toRenderWatchlist.title,
      playlists: [
        toRenderWatchlist
      ]
    }
    res.render("run", toRender)
    return
  } else if (watchlist === "false") {
    const toRenderNotWatchlist = await runForLatestTracks(false)
    const toRender = {
      title: toRenderNotWatchlist.title,
      playlists: [
        toRenderNotWatchlist
      ]
    }
    res.render("run", toRender)
    return
  } else {
    const toRenderNotWatchlist = await runForLatestTracks(false)
    const toRenderWatchlist = await runForLatestTracks(true)  
    const toRender = {
      title: "",
      playlists: [
        toRenderNotWatchlist,
        toRenderWatchlist
      ]
    }
    res.render("run", toRender)
    return
  }
})

export const runForArtist = async (artist: ArtistModel) => {
  let artistsAlbums: SpotifyAlbum[] = []
  try {
    artistsAlbums = await getArtistAndRelatedAlbums(artist)
  } catch (error) {
    console.error(error)
    if (error instanceof ArtistsAlbumsError) {
      return {
        title: "Error!",
        artistName: artist.name,
        message: error.message,
        error: error.error
      }
    }
  }

  if (artistsAlbums.length === 0) {
    return {
      title: "Error",
      artistName: artist.name,
      message: "No albums"
    }
  }

  const artistNames = [artist.name]

  if (artist.related_artists) {
    for (const relatedArtist of artist.related_artists) {
      artistNames.push(relatedArtist.name)
    }
  }

  let artistsTracks: SpotifyTrack[] = []
  try {
    artistsTracks = await artistTracksByAlbum(artistsAlbums, artistNames)
  } catch (error) {
    console.error(error)
    if (error instanceof AlbumsTracksError) {
      return {
        title: "Error!",
        artistName: artist.name,
        message: error.message,
        error: error.error
      }
    }
  }

  if (artistsTracks.length === 0) {
    return {
      title: "Error!",
      artistName: artist.name,
      message: "No tracks"
    }
  }

  let playlistResponse
  try {
    playlistResponse = await create_playlist(artist.name)
  } catch (error) {
    if (error instanceof CreatePlaylistError) {
      return {
        title: "Error!",
        artistName: artist.name,
        message: error.message,
        error: error.error
      }
    }
  }
  if (playlistResponse === undefined) {
    return {
      title: "Error!",
      artistName: artist.name,
      message: "No playlist, cannot continue"
    }
  }

  const playlistId = playlistResponse.id
  try {
    await addAllAPITracksToPlaylist(playlistId, artistsTracks)
  } catch (error) {
    console.error(error)
    if (error instanceof PlaylistTracksError) {
      return {
        title: "Error!",
        artistName: artist.name,
        error: "Something went wrong when adding tracks to playlist. Try again.",
        errorStatus: error.error.body.error.status,
        errorMessage: error.error.body.error.message
      }
    }
  }

  return {
    title: "Created!",
    artistName: artist.name,
    error: null,
    errorStatus: null,
    errorMessage: null
  }
}