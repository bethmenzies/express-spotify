import Artist from './models/artist'
import type { UpdateQuery } from 'mongoose'
import type { ArtistFields, ArtistModel } from "../../utils/typeUtils"

export const findArtistById = async (id: string): Promise<ArtistModel | null> => {
  return await Artist.findById(id).exec()
}

export const findArtistsByWatchlist = async (watchlist: boolean): Promise<ArtistModel[]> => {
  return await Artist.find({ watchlist: watchlist }, {}).sort({ name: 1 }).exec()
}

export const doesArtistExist = async (name: string, watchlist: boolean): Promise<boolean> => {
  const artist = await Artist.findOne({ name: name, watchlist: watchlist })
    .collation({ locale: "en", strength: 2 })
    .exec()
  return artist !== undefined && artist !== null
}

export const createRelatedArtist = async (name: string, spotify_id: string): Promise<ArtistModel> => {
  return new Artist({
    name: name,
    spotify_id: spotify_id
  })
}

export const findArtistByIdAndUpdate = async (id: string, updateParams: UpdateQuery<ArtistFields>) => {
  await Artist.findByIdAndUpdate(id, updateParams).exec()
}

export const findArtistByIdAndDelete = async (id: string) => {
  await Artist.findByIdAndDelete(id).exec()
}

export const getNumberOfArtistsInWatchlist = async (watchlist: boolean): Promise<number> => {
  return await Artist.countDocuments({ watchlist: watchlist }).exec()
}

export const updateArtistWithNewInformation = async (name: string, spotifyId: string, watchlist: boolean, id: string) => {
  await findArtistByIdAndUpdate(id, {
    name: name,
    spotify_id: spotifyId,
    watchlist: watchlist
  })
}

export const saveNewArtist = async (name: string, spotifyId: string, relatedArtists: { name: string, spotify_id: string }[], watchlist: boolean) => {
  const newArtist = new Artist({
    name: name,
    spotify_id: spotifyId,
    related_artists: relatedArtists,
    watchlist: watchlist
  })
  await newArtist.save()
}