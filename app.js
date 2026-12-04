import express from "express";
import cors from "cors";
import session from "express-session";
import dbuser from "./config/Database.js";
import db from "./config/db.js";

import dotenv from "dotenv";
import  SequelizeStore  from "connect-session-sequelize";
import UserRoute from "./routes/UserRoute.js";

import Queries from "./routes/QueriesRoute.js"

import AuthRoute from "./routes/AuthRoute.js";
import bodyParser from "body-parser";

import Users from "./models/UserModel.js";


import https from "https";
import fs from "fs";


dotenv.config();

const app = express();
app.use(bodyParser.json());

const sessionStore=SequelizeStore(session.Store);

const store = new sessionStore({
    db:dbuser
});
app.use('/uploads', express.static('uploads'));

(async()=>{
    //await db.sync();
    
   
    await Users.sequelize.sync();

    
})();




app.use(session({
    secret:process.env.SESS_SECRET,
    resave:false,
    saveUninitialized:"true",
    store:store,
    cookie:{
        secure:'auto'
    }
}))


app.use(cors({
    credentials:true,
    origin:'https://insight.cmtprooptiki.gr',
    allowedHeaders: ['Content-Type', 'Authorization'],  // Allow specific headers
    preflightContinue: false,  // Set to false to handle OPTIONS in route
    optionsSuccessStatus: 204,  // 204 status code for successful OPTIONS request
    methods: ['GET', 'POST', 'OPTIONS', 'PUT', 'DELETE','PATCH'],
}));

app.use(express.json());
app.use(UserRoute);
app.use(AuthRoute);

app.use(Queries);

// store.sync();

/* ── HTTPS server ─────────────────────────────────────────── */
// Certificate paths and port live in the server's .env, not in git.
const { SSL_KEY_PATH, SSL_CERT_PATH, APP_PORT } = process.env;
if (!SSL_KEY_PATH || !SSL_CERT_PATH || !APP_PORT) {
    console.error('Missing SSL_KEY_PATH, SSL_CERT_PATH or APP_PORT in .env');
    process.exit(1);
}

// Both paths may point to the same file (e.g. cPanel's /var/cpanel/ssl/apache_tls/<domain>/combined,
// which holds key + certificate + intermediate chain).
const readCredentials = () => ({
    key:  fs.readFileSync(SSL_KEY_PATH),
    cert: fs.readFileSync(SSL_CERT_PATH),
});

const httpsServer = https.createServer(readCredentials(), app);

// Re-read the certificate every 12 hours so the server picks up a renewed one
// without a restart. On failure, keep the current one.
setInterval(() => {
    try {
        httpsServer.setSecureContext(readCredentials());
        console.log('SSL certificate reloaded');
    } catch (error) {
        console.error('SSL certificate reload failed, keeping the current one:', error.message);
    }
}, 12 * 60 * 60 * 1000);

httpsServer.listen(APP_PORT, () => {
    console.log("Server up and running over HTTPS....");
});