const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();

const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('conectado a la db'))
.catch(err => console.error('no se pudo conectar'));

//Creamos schemas
const exerciseSchema = new mongoose.Schema({
  description: { type: String, required: true },
  duration: { type: Number, required: true },
  date: Date
});

const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  log: [exerciseSchema]
}); 

const User = mongoose.model('User', userSchema); //Creamos modelo



app.use(cors());
app.use(express.static('public'));

//Para que express pueda leer datos enviados desde formulario HTML o desde el body de la peticion
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

//Ruta para agregar un usuario
app.post('/api/users', async (req, res) => {
  try {
    const { username } = req.body;
    const newUser = new User({ username });
    await newUser.save();

    res.json({ 
      username: newUser.username,
      _id: newUser._id
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'Error al crear al usuario'});
  }
});

//Ruta para mostrar lista de usuarios
app.get('/api/users', async(req, res) => {
  try {
    const users = await User.find({}, 'username _id');
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener los usuarios' });
  }
});

//Ruta para ejercicios
app.post('/api/users/:_id/exercises', async (req, res) => {
  try {
    const { _id } = req.params;
    const { description, duration, date } = req.body;

    const user = await User.findById(_id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const exerciseDate = date ? new Date(date) : new Date();
    const exercise = {
      description,
      duration: Number(duration),
      date: exerciseDate
    };

    user.log.push(exercise);
    await user.save();

    res.json({
      _id: user._id,
      username: user.username,
      description: exercise.description,
      duration: exercise.duration,
      date: exercise.date.toDateString()
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al agregar ejercicio' });
  }
});

app.get('/api/users/:_id/logs', async (req, res) => {
  const { _id } = req.params;
  const { from, to, limit } = req.query;

  try {
    const user = await User.findById(_id);

    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    let log = user.log;
    if (from) {
      const fromDate = new Date(from);
      log = log.filter(ex => new Date(ex.date) >= fromDate);
    }
    if (to) {
      const toDate = new Date(to);
      log = log.filter(ex => new Date(ex.date) <= toDate); 
    }
    if (limit) log = log.slice(0, parseInt(limit));

    log = log.map(ex => ({
      description: ex.description,
      duration: ex.duration,
      date: ex.date ? new Date(ex.date).toDateString() : new Date().tpDateString()
    }));

    res.json({
      username: user.username, 
      count: log.length,
      _id: user._id,
      log: log
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }

});


const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
});
