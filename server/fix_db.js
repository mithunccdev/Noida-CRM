import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = `mongodb://mithunaes_db_user:3zYtJVregaHASUJ1@ac-wedlnd6-shard-00-00.l90xyxi.mongodb.net:27017,ac-wedlnd6-shard-00-01.l90xyxi.mongodb.net:27017,ac-wedlnd6-shard-00-02.l90xyxi.mongodb.net:27017/crm_vcare?ssl=true&replicaSet=atlas-jchnwr-shard-0&authSource=admin&retryWrites=true&w=majority`;

mongoose.connect(uri)
  .then(async () => {
    const list = await mongoose.connection.collection('complaints').find({}).toArray();
    for (const c of list) {
        if (!c.complaintNo || !c.complaintNo.startsWith('KVT')) {
            const now = new Date();
            const yy = String(now.getFullYear()).slice(-2);
            const mm = String(now.getMonth() + 1).padStart(2, '0');
            const dd = String(now.getDate()).padStart(2, '0');
            const random = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
            const newNo = `KVT${yy}${mm}${dd}${random}`;
            await mongoose.connection.collection('complaints').updateOne(
                { _id: c._id },
                { $set: { complaintNo: newNo } }
            );
            console.log(`Updated complaint ${c._id} to ${newNo}`);
        }
    }
    console.log('Update complete.');
    mongoose.disconnect();
  })
  .catch(console.log);
