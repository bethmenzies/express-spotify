import asyncHandler from "express-async-handler"
import Track from "../services/db/models/track"

export const refresh = asyncHandler(async (req, res) => {
  const watchlist = req.query.watchlist
  res.render('refresh', { 
    title: 'Refresh Cache',
    watchlist: watchlist
  })
})

export const confirm = asyncHandler(async (req, res) => {
  await Track.updateMany({"to_include": false}, {"$set":{"to_include": true}}).exec()
  res.redirect("/")
})