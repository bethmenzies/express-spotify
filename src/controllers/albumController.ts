import { get_albums_by_artist } from "../services/spotify/album"
import { findArtistsByWatchlist, createRelatedArtist } from "../services/db/artists"
import { getOldDate } from "../utils/dateUtils"
import { SPOTIFY_LIMIT, VARIOUS_ARTISTS } from "../utils/constants"
import { ArtistsAlbumsError } from "../errors"
import { SpotifyAlbum, SpotifyArtist, ArtistModel } from "../utils/typeUtils"

export const getRecentAlbums = async (watchlist: boolean): Promise<SpotifyAlbum[]> => {
  const recentAlbums = []
  const artists = await findArtistsByWatchlist(watchlist)
  try {
    for (const artist of artists) {
      const albums = await getArtistAndRelatedRecentAlbums(artist)
      const sortedAlbums = sortAlbumsByDate(albums)
      const dedupedAlbums = deduplicateAlbums(sortedAlbums)
      recentAlbums.push(...dedupedAlbums)
    }
  } catch (error) {
    console.error(error)
    throw error
  }
  return recentAlbums
}

export const getArtistAndRelatedRecentAlbums = async (artist: ArtistModel) => {
  const albums = []
  try {
    const artistAlbums = await getAlbumsByArtist(artist)
    const filteredAlbumsByDate = filterAlbumsByDate(artistAlbums)
    const albumsAndRelated = setAlbumsWithRelatedArtists(filteredAlbumsByDate, artist.name, artist.spotify_id, artist.watchlist!, '', '')
    albums.push(...albumsAndRelated)
    if (artist.related_artists && artist.related_artists.length > 0) {
      for (const relatedArtist of artist.related_artists) {
        const relatedArtistModel: ArtistModel = await createRelatedArtist(relatedArtist.name, relatedArtist.spotify_id)
        const relatedArtistAlbums = await getAlbumsByArtist(relatedArtistModel)
        const filteredRelatedAlbumsByDate = filterAlbumsByDate(relatedArtistAlbums)
        const relatedAlbumsAndRelated = setAlbumsWithRelatedArtists(filteredRelatedAlbumsByDate, artist.name, artist.spotify_id, artist.watchlist!, relatedArtist.name, relatedArtist.spotify_id)
        albums.push(...relatedAlbumsAndRelated)
      }
    }
  } catch (error) {
    console.error(error)
    throw error
  }
  return albums
}

export const getArtistAndRelatedAlbums = async (artist: ArtistModel) => {
  const albums = []
  try {
    const artistsAlbums = await getAlbumsByArtist(artist)
    albums.push(...artistsAlbums)
    if (artist.related_artists && artist.related_artists.length > 0) {
      for (const relatedArtist of artist.related_artists) {
        const relatedArtistModel: ArtistModel = await createRelatedArtist(relatedArtist.name, relatedArtist.spotify_id)
        const relatedArtistAlbums = await getAlbumsByArtist(relatedArtistModel)
        albums.push(...relatedArtistAlbums)
      }
    }
  } catch (error) {
    console.error(error)
    throw error
  }
  const sortedAlbums = sortAlbumsByDate(albums)
  const dedupedAlbums = deduplicateAlbums(sortedAlbums)
  return dedupedAlbums
}

export const getAlbumsByArtist = async (artist: ArtistModel) => {
  const albumsResponse = await getArtistAlbums(artist)
  const artistAlbums = filterAlbums(albumsResponse)
  return artistAlbums
}

export const getArtistAlbums = async (artist: ArtistModel): Promise<SpotifyAlbum[]> => {
  const albums: SpotifyAlbum[] = []
  let body
  try {
    body = await get_albums_by_artist(artist.spotify_id, 1, 0)
  } catch (error) {
    console.error(error)
    throw new ArtistsAlbumsError(artist, error)
  }
  const total = body.total
  const iterations = Math.floor(total/SPOTIFY_LIMIT)
  for (let j = 0; j <= iterations; j++) {
    let body
    try {
      body = await get_albums_by_artist(artist.spotify_id, SPOTIFY_LIMIT, j*SPOTIFY_LIMIT)
    } catch (error) {
      console.error(error)
      throw new ArtistsAlbumsError(artist, error)
    }
    albums.push(...body.items)
  }
  return albums
}

export const filterAlbumsByDate = (albums: SpotifyAlbum[]): SpotifyAlbum[] => {
  const date = getOldDate()
  return albums.filter((album) => { return album.release_date > date })
}

export const filterAlbums = (albums: SpotifyAlbum[]): SpotifyAlbum[] => {
  return albums.filter((album) => !album.artists.map((artist: SpotifyArtist): string => artist.name.toLowerCase()).includes(VARIOUS_ARTISTS))
}

export const setAlbumsWithRelatedArtists = (albums: SpotifyAlbum[], artistName: string, artistSpotifyId: string, artistWatchlist: boolean, relatedArtistName: string, relatedArtistSpotifyId: string): SpotifyAlbum[] => {
  return albums.map(album => { album.artist = { name: artistName, spotify_id: artistSpotifyId, watchlist: artistWatchlist }; album.relatedArtist = { name: relatedArtistName, spotify_id: relatedArtistSpotifyId }; return album })
}

export const sortAlbumsByDate = (albums: SpotifyAlbum[]): SpotifyAlbum[] => {
  return albums.sort((a,b) => (a.release_date > b.release_date) ? 1 : ((b.release_date > a.release_date) ? -1 : 0))
}

export const deduplicateAlbums = (albums: SpotifyAlbum[]): SpotifyAlbum[] => {
  const map = new Map()
  albums.forEach(o => map.set(o.id, o))
  return [...map.values()]
}