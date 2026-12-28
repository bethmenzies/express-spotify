import asyncHandler from "express-async-handler"
import { updateTracks } from "../services/db/tracks"

export const refresh = asyncHandler(async (req, res) => {
  const watchlist = req.query.watchlist
  res.render('refresh', { 
    title: 'Refresh Cache',
    watchlist: watchlist
  })
})

export const confirm = asyncHandler(async (req, res) => {
  await updateTracks({ "to_include": false }, { "$set":{ "to_include": true } })
  res.redirect("/")
})