const express = require("express")
const { Client } = require("pg")
const morgan = require("morgan")

const app = express()
const PORT = process.env.PORT || 3000

const client = new Client({
  user: "postgres",
  database: "postgres",
  password: "postgres",
  host: "localhost",
  port: 5432,
})

app.use(express.json())

morgan.token("body", (req) => {
  return Object.keys(req.body).length ? JSON.stringify(req.body) : ""
})

// 2. Define a custom token for the current date/time
morgan.token("date", () => {
  return new Date().toISOString()
})

// 3. Combine tokens into a clean, readable standard format string
// Format: [TIMESTAMP] METHOD URL STATUS RESPONSE_TIMEms - REQ_BODY
const logFormat = "[:date] :method :url :status :response-time[3]ms - :body"

// 4. Inject Morgan into the Express middleware pipeline
app.use(morgan(logFormat))

const placeOrderHandler = async ({ productId, userId, quantity }) => {

  await client.query("begin")
  console.log("transaction session started")

  try {
        // get the product
    const products = await client.query(
      `select ctid, * from products where id = ${productId}`,
    )

    // check if product stock available
    if (products.rowCount === 0 || products.rows[0].stock === 0) {
      return {
        message: "product not available",
      }
    }

    // deduct product stock
    const updatedProducts = await client.query(
      `update products set stock = stock - ${quantity} where id = ${productId} returning ctid, *`,
    )

    // create row in order table
    const newOrder = await client.query(
      `insert into orders(product_id, user_id, quantity) values($1,$2,$3) returning ctid, *`,
      [productId, userId, quantity],
    )

    await client.query("commit")
    console.log("transaction session commited")

    return {
      message: "order placed",
      orderId: newOrder.rows[0].id
    }

  } catch (e) {
    console.log("Something went wrong, rolling back", e)
    await client.query("rollback")
    console.log("Transaction session rollbacked")

    return {
      message: "something went wrong",
    }
  }
}

app.post("/place-order", async (req, res) => {
  try {
    const body = req.body
    const { productId, quantity, userId } = body

    const resp = await placeOrderHandler({
      productId,
      quantity,
      userId,
    })

    return res.json(resp)
  } catch (err) {
    console.log("error while handling the request", err)
    res.json({
      message: "something went wrong",
    })
  }
})

client.connect(() => {
  app.listen(PORT, () => {
    console.log(`listening on port ${PORT}`)
  })
})

module.exports = app
