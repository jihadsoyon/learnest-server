const express = require('express');
const cors = require('cors');
require('dotenv').config()
const { MongoClient, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require('jose-cjs');
const port = process.env.PORT || 5000;

const app = express()

app.use(cors());
app.use(express.json())

app.get('/', (req, res) => {
    res.send('Hello World!')
})


const client = new MongoClient(process.env.MONGODB_URI);

const JWKS = createRemoteJWKSet(
    new URL(`${process.env.Client_url}/api/auth/jwks`)
)

const verifyToken = async (req, res, next) => {
    const header = req?.headers?.authorization

    // console.log(token);
    if (!header) {
        return res.status(401).json({ message: "Unauthorized" })
    }
    const token = header.split(" ")[1]
    if (!token) {
        return res.status(401).json({ message: "Unauthorized" })
    }
    try {
        const { payload } = await jwtVerify(token, JWKS);
        console.log(payload);
        next()
    } catch (error) {
        return res.status(403).json({ message: "Forbidden" })
    }


}




const run = async () => {
    try {
        // await client.connect();
        const db = client.db('learnnest')
        const coursesCollection = db.collection('courses');
        const enrolledCourseCollection = db.collection('enrolledCourse')

        app.post('/courses', verifyToken, async (req, res) => {
            const coursesData = req.body;
            const result = await coursesCollection.insertOne(coursesData)
            res.send(result);
        })

        app.get('/courses', async (req, res) => {
            const result = await coursesCollection.find().toArray();
            res.send(result)
        })

        app.get('/courses/:id', verifyToken, async (req, res) => {
            const { id } = req.params;
            if (!ObjectId.isValid(id)) {
                return res.status(400).send({ message: 'Invalid ID format' });
            }
            const result = await coursesCollection.findOne({ _id: new ObjectId(id) });
            if (!result) {
                return res.status(404).send({ message: 'Course not found' });
            }
            res.send(result);
        });

        app.patch('/courses/:id', verifyToken, async (req, res) => {
            const { id } = req.params;
            const updatedData = req.body
            const result = await coursesCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updatedData }
            )
            res.send(result);
        })

        app.delete('/courses/:id', verifyToken, async (req, res) => {
            const { id } = req.params;
            const result = await coursesCollection.deleteOne(
                { _id: new ObjectId(id) }
            )
            res.send(result);
        })

        app.post('/enrolledCourse', verifyToken, async (req, res) => {
            const enrolledCourseData = req.body;
            const result = await enrolledCourseCollection.insertOne(enrolledCourseData)
            res.send(result);
        });

        app.get('/enrolledCourse/:userID', verifyToken, async (req, res) => {
            const { userID } = req.params;
            const result = await enrolledCourseCollection.find({ userID }).toArray()
            res.send(result);
        })

        app.delete('/enrolledCourse/:id', verifyToken, async (req, res) => {
            const { id } = req.params;
            if (!ObjectId.isValid(id)) {
                return res.status(400).send({ message: 'Invalid ID format' });
            }
            const result = await enrolledCourseCollection.deleteOne({ _id: new ObjectId(id) });
            res.send(result);
        });


        // await client.db('admin').command({ ping: 1 });
        console.log("You successfully connected to MongoDB!");
    } catch (err) {
        console.dir(err);
    }

}


run()

if (!process.env.VERCEL) {
    app.listen(port, () => {
        console.log(`Example app listening on port ${port}`);
    });
}

module.exports = app;