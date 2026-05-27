const postgres = require("postgres")

const sql = postgres("psql://postgres:postgres@localhost:5432/postgres")

const getRandomInt = (min, max) => {
  return Math.floor(Math.random() * max) + min
}

const getRandomFloat = (min, max) => {
  return Math.random() * max + min
}

const seedUsers = async () => {
  console.log("Seeding users")

  const users = Array.from({ length: 100 }).map((user, index) => {
    return {
      name: `user-${index + 1}`,
    }
  })

  console.log(`Created ${users.length} users`)

  const rows = sql(users)

  await sql`insert into users ${rows}`

  sql.end()

  console.log("Seeded users into database")
}

const seedProducts = async () => {
  console.log("Seeding products")

  const products = Array.from({
    length: 100,
  }).map((item, index) => {
    return {
      name: `product-${index + 1}`,
      stock: getRandomInt(100, 1000),
      price: getRandomFloat(100, 1000),
    }
  })
  console.log("Created products")

  const rows = sql(products)

  await sql`insert into products ${rows}`

  sql.end()

  console.log("Seeded products into database")
}

const seed = async () => {
  const sql = postgres("psql://postgres:postgres@localhost:5432")
  await Promise.all([seedProducts(),seedUsers()])
}

seed()
