require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dns = require('dns');
const bodyParser = require('body-parser');
const app = express();

// Basic Configuration
const port = process.env.PORT || 3000;

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

app.use(cors());

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

// Your first API endpoint
app.get('/api/hello', function(req, res) {
  res.json({ greeting: 'hello API' });
});

const urlSchema = new mongoose.Schema({ original_url: { type: String, required: true }, short_url: { type: Number, required: true } });
const Url = mongoose.model('Url', urlSchema);

app.post('/api/shorturl', function(req, res) {
  let inputUrl = req.body.url;
  let parsed;
  try {
    parsed = new URL(inputUrl);
  } catch (e) {
    return res.json({ error: 'invalid url' });
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.json({ error: 'invalid url' });
  }
  dns.lookup(parsed.hostname, function(err) {
    if (err) {
      return res.json({ error: 'invalid url' });
    }
    Url.findOne({ original_url: inputUrl }, function(err, found) {
      if (err) {
        return res.json({ error: 'invalid url' });
      }
      if (found) {
        return res.json({ original_url: found.original_url, short_url: found.short_url });
      }
      Url.countDocuments({}, function(err, count) {
        if (err) {
          return res.json({ error: 'invalid url' });
        }
        let newUrl = new Url({ original_url: inputUrl, short_url: count + 1 });
        newUrl.save(function(err, saved) {
          if (err) {
            return res.json({ error: 'invalid url' });
          }
          res.json({ original_url: saved.original_url, short_url: saved.short_url });
        });
      });
    });
  });
});

app.get('/api/shorturl/:short_url', function(req, res) {
  Url.findOne({ short_url: req.params.short_url }, function(err, found) {
    if (err || !found) {
      return res.json({ error: 'invalid url' });
    }
    res.redirect(found.original_url);
  });
});

app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});
