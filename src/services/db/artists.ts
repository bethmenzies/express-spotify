import Artist from './models/artist'
import { ArtistModel } from "../../utils/typeUtils"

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