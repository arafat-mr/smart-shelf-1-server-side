const express = require("express");
const cors = require("cors");
const app = express();
const jwt = require("jsonwebtoken");
const port = process.env.PORT || 3000;
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId, Long } = require("mongodb");
// middleware
app.use(express.json());
app.use(cors());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@mydatabase.9tcbic6.mongodb.net/?retryWrites=true&w=majority&appName=MyDataBase`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true, 
  },
});

async function run() {
  try {
    // await client.connect();

    //   find
    const booksCollection = client.db("virtual-bookshelf").collection("books");
    const reviewCollection = client
      .db("virtual-bookshelf")
      .collection("reviews");

    //    book api
    app.get("/books", async (req, res) => {
      const email = req.query.email;

      const query = {};
      if (email) {
        query.user_email = email;
      }
      const cursor = booksCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    });

    //    post books
    app.post("/books", async (req, res) => {
      const addedBooks = req.body;

      console.log(addedBooks);
      const result = await booksCollection.insertOne(addedBooks);
      res.send(result);
    });

    //  get single by id

    app.get("/books/:id", async (req, res) => {
      const id = req.params.id;

      const query = { _id: new ObjectId(id) };
      const result = await booksCollection.findOne(query);
      res.send(result);
    });

    // update

    app.put("/books/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedTasks = req.body;

      let updatedDoc = {};

      if (updatedTasks.upvote === true || updatedTasks.upvote === "true") {
        updatedDoc = {
          $inc: { upvote: 1 },
        };
      } else {
        const { reading_status, ...otherFields } = updatedTasks;

        updatedDoc = {
          $set: {
            ...otherFields,
            ...(reading_status && { reading_status }),
          },
        };
      }

      const result = await booksCollection.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    // delete
    app.delete("/books/:id", async (req, res) => {
      const id = req.params.id;

      const query = { _id: new ObjectId(id) };

      const result = await booksCollection.deleteOne(query);

      res.send(result);
    });
    //   review

    app.post("/reviews", async (req, res) => {
      const review = req.body;

      const result = await reviewCollection.insertOne(review);
      res.send(result);
    });

    // get review
    app.get("/reviews", async (req, res) => {
      try {
        const result = await reviewCollection.find({}).toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ message: "Failed to fetch reviews", error });
      }
    });
    //   update review
    app.put("/reviews/:id", async (req, res) => {
      const { id } = req.params;
      const updatedReview = req.body.review_text;

      try {
        const result = await reviewCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: { review_text: updatedReview, edited_at: new Date() } }
        );
        res.send(result);
      } catch (error) {
        res.status(500).send({ message: "Failed to update review", error });
      }
    });

    //  delete review

    app.delete("/reviews/:id", async (req, res) => {
      const { id } = req.params;

      try {
        const result = await reviewCollection.deleteOne({
          _id: new ObjectId(id),
        });
        res.send(result);
      } catch (error) {
        res.status(500).send({ message: "Failed to delete review", error });
      }
    });

    // single
    app.get("/reviews/books/:id", async (req, res) => {
      const bookId = req.params.id;

      try {
        const query = { book_id: bookId };
        const result = await reviewCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        res
          .status(500)
          .send({ message: "Failed to fetch book reviews", error });
      }
    });
    // status update
    app.patch("/books/:id", async (req, res) => {
      const id = req.params.id;
      const { reading_status } = req.body;

      try {
        const result = await booksCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: { reading_status } }
        );

        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed to update reading status" });
      }
    });
  } finally {
    // await client.close();
  }
}
run();

app.get("/", (req, res) => {
  res.send("App is running ");
});

app.listen(port, () => {
  console.log(`Server is running in port ${port} `);
});
