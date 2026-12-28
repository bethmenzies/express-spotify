import type { HydratedDocument } from 'mongoose'

export type TrackFields = {
  album: {
    artist: {
      name: string,
      related_artist?: {
        name?: string,
        spotify_id?: string
      },
      spotify_id: string, 
      watchlist: boolean
    },
    name: string,
    release_date?: string,
    spotify_id: string
  },
  name: string,
  playlist_position?: number,
  spotify_id: string,
  to_include?: boolean,
  track_number?: number,
  uri: string,
  url?: string,
  watchlist: boolean
}

export type TrackModel = HydratedDocument<TrackFields>

export type ArtistFields = {
  name: string,
  related_artists?: [{
    name: string,
    spotify_id: string
  }],
  spotify_id: string, 
  watchlist?: boolean
}

export type ArtistModel = HydratedDocument<ArtistFields>

export type SpotifyAlbum = {
  album_type?: string,
  external_urls?: {
    spotify: string
  },
  href?: string,
  id: string,
  name: string,
  release_date: string,
  type?: string,
  uri?: string,
  artists: SpotifyArtist[],
  artist?: {
    name: string,
    spotify_id: string,
    watchlist:boolean
  },
  relatedArtist?: {
    name: string,
    spotify_id: string
  }
}

export type SpotifyArtist = {
  external_urls?: {
    spotify: string
  },
  href?: string,
  id?: string,
  name: string,
  type?: string,
  uri?: string
}

export type SpotifyTrack = {
  artists: SpotifyArtist[],
  duration_ms?: number,
  external_urls?: {
    spotify: string
  },
  href?: string,
  id?: string,
  name: string,
  track_number?: number,
  type?: string,
  uri: string,
  album?: SpotifyAlbum,
  priority?: number,
  playlist_position?: number
}

export type SpotifyPlaylist = {
  id: string,
  name: string
}

export type SpotifyOptions = {
  hostname: string,
  path: string,
  method: string,
  headers: {
    Authorization: string
  },
  json: boolean
}