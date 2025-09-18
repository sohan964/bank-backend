const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();

const port = process.env.PORT || 5000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const jwt = require('jsonwebtoken');

//middleware
app.use(cors());
app.use(express.json());


const uri = "mongodb+srv://ebankingUser:rVnTU0qYXnuNwqPe@cluster0.idnty.mongodb.net/?appName=Cluster0";
//const uri = mongodb+srv://restaurantUser:qmjHhPvm8vmrtcaa@cluster0.8v7eukl.mongodb.net/?appName=Cluster0';
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

app.get('/', (req, res) => {
    res.send('restaurant is running');
})


async function run() {
    console.log("mongo is online")
    try {

        const userCollection = client.db('ebankings').collection('users');
        const productCollection = client.db('ebankings').collection('products');
        const accountCollection = client.db('ebankings').collection('accounts')

        //jwt
        app.post('/jwt', async (req, res) => {
            const user = req.body;
            const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
                expiresIn: '1h'
            })
            res.send({ token });
        })

        //verifytoken middleware
        const verifyToken = (req, res, next) => {
            console.log('inside verify token', req.headers.authorization);
            if (!req.headers.authorization) return res.status(401).send({ message: 'forbidden access' });
            const token = req.headers.authorization.split(' ')[1];
            if (!token) {
                return res.status(401).send({ message: 'forbidden access' });
            }
            jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (error, decoded) => {
                if (error) {
                    return res.status(401).send({ message: 'forbidden access' })
                }
                req.decoded = decoded;
                next();
            })

        }

        //verify admin
        const verifyAdmin = async (req, res, next) => {
            const email = req.decoded.email;
            const query = { email: email };
            const user = await userCollection.findOne(query);
            const isAdmin = user?.role === 'admin';
            if (!isAdmin) {
                return res.status(403).send({ message: 'forbidden access' });
            }
            next();
        }

        //check admin 
        app.get('/user/admin/:email', verifyToken, async (req, res) => {
            const email = req.params.email;
            if (email !== req.decoded.email) {
                return res.status(403)._construct({ message: 'unauthorized access' });
            }
            const query = { email: email };
            const user = await userCollection.findOne(query);
            let admin = false;
            if (user) {
                admin = user.role === 'admin';
            }
            res.send({ admin });
        })



        //create user
        app.post('/users/signup', async (req, res) => {
            const user = req.body;

            const query = { email: user.email }
            const existingUser = await userCollection.findOne(query);
            console.log(existingUser);
            if (existingUser) {
                return res.send({ message: "this user is exist" });
            }

            const newUser = {
                ...user,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await userCollection.insertOne(newUser);
            res.send(result);
        });

        //get ALlusers 
        app.get('/users/allusers', async (req, res) => {

            const result = await userCollection.find().toArray();
            res.send(result);
        })

        //getuser by email
        app.get("/users/:email", async (req, res) => {
            const email = req.params.email;
            const query = { email };
            const result = await userCollection.findOne(query);
            res.send(result);
        })



        //about products
        //get all products
        app.get("/products/allproducts", async (req, res) => {
            const result = await productCollection.find().toArray();
            res.send(result);
        })


        //about customer account
        app.post("/accounts/createaccount", async (req, res) => {
            const account = req.body;
            const query = { email: account.email }

            // console.log("the query", query);
            const existingAccount = await accountCollection.findOne(query);
            // console.log("exits", existingAccount)
            if (existingAccount) {
                return res.send({ message: "this user is exist" });
            }

            // Function to generate a random 10-digit account number
            const generateAccountNumber = async () => {
                let number;
                let exists = true;
                while (exists) {
                    number = Math.floor(1000000000 + Math.random() * 9000000000).toString();
                    exists = await accountCollection.findOne({ accountNumber: number });
                }
                return number;
            };

            const newAccount = {
                ...account,
                accountNumber: await generateAccountNumber(),
                createdAt: new Date(),
                updatedAt: new Date()
            };
            const result = await accountCollection.insertOne(newAccount);
            console.log(result);
            res.send(result);

        })


        app.get("/accounts/getaccount/:email", async(req, res) =>{
            const email = req.params.email;

            const query = {email};

            const Account = await accountCollection.findOne(query);

            res.send(Account);
        })






    }
    finally {

    }
}
run().catch(console.dir);

app.listen(port, () => {
    console.log('bank is running on port:' + port)
})