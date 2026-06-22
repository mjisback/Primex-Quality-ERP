
const express = require('express');
const mysql = require('mysql2');
const app = express();
app.use(express.json());
app.use(require('cors')());

const db = mysql.createConnection({
 host:'localhost',
 user:'root',
 password:'YOUR_PASSWORD',
 database:'production_db'
});

db.connect();

// LOGIN
app.post('/login',(req,res)=>{
 const {username,password}=req.body;
 db.query("SELECT * FROM users WHERE username=? AND password=?",
 [username,password],(err,result)=>{
  if(result.length>0) res.send({status:'success',user:result[0]});
  else res.send({status:'fail'});
 });
});

// PARTS
app.get('/parts',(req,res)=>{
 db.query("SELECT * FROM parts",(err,result)=>res.send(result));
});

// ENTRY
app.post('/entry',(req,res)=>{
 let d=req.body;

 db.query("SELECT * FROM parts WHERE id=?",[d.part_id],(err,result)=>{
  let p=result[0];
  let daily=p.monthly_requirement/30;
  let total=d.opening_stock + d.production_qty;
  let closing=total - d.dispatch;
  let coverage=closing/daily;

  let status=coverage<3?'RED':coverage<=5?'ORANGE':'GREEN';

  db.query(`INSERT INTO daily_data 
  (part_id,date,production_qty,dispatch,closing_stock,coverage_days,status)
  VALUES (?,?,?,?,?,?,?)`,
  [d.part_id,new Date(),d.production_qty,d.dispatch,closing,coverage,status]);

  res.send({closing,coverage,status});
 });
});

// DASHBOARD
app.get('/dashboard',(req,res)=>{
 db.query(`SELECT p.part_name,
 MAX(d.closing_stock) closing,
 MAX(d.coverage_days) coverage,
 MAX(d.status) status
 FROM daily_data d JOIN parts p ON d.part_id=p.id
 GROUP BY p.part_name`,
 (err,result)=>res.send(result));
});

app.listen(3000,'0.0.0.0');
