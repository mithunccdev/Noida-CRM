import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = `mongodb://mithunaes_db_user:3zYtJVregaHASUJ1@ac-wedlnd6-shard-00-00.l90xyxi.mongodb.net:27017,ac-wedlnd6-shard-00-01.l90xyxi.mongodb.net:27017,ac-wedlnd6-shard-00-02.l90xyxi.mongodb.net:27017/crm_vcare?ssl=true&replicaSet=atlas-jchnwr-shard-0&authSource=admin&retryWrites=true&w=majority`;

const schema = new mongoose.Schema({}, { strict: false });
const Complaint = mongoose.model('Complaint', schema);

mongoose.connect(uri)
  .then(async () => {
    console.log('Connected.');
    const count = await Complaint.countDocuments();
    console.log('Total Complaints:', count);
    const complaints = await Complaint.find().limit(5);
    console.log(JSON.stringify(complaints, null, 2));
    mongoose.disconnect();
  })
  .catch(console.log);
