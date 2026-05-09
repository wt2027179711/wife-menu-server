const express = require('express');
const multer  = require('multer');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

// 自动创建照片存储目录
if (!fs.existsSync('./photos')) fs.mkdirSync('./photos');

// 照片存储配置
const storage = multer.diskStorage({
  destination: './photos/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}_${Math.random().toString(36).substr(2, 6)}.jpg`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// 内存中保存订单
let orders = [];

// ─── 接口：老婆提交订单（含照片）───────────────────────────────
app.post('/order', upload.array('photos'), (req, res) => {
  try {
    const order = {
      id: Date.now(),
      dishes: JSON.parse(req.body.dishes),
      photos: req.files.map(f => f.filename),
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      status: '待处理',
    };
    orders.unshift(order);
    console.log(`📦 新订单！${order.time}，菜品：${order.dishes.map(d => d.name).join('、')}`);
    res.json({ success: true, orderId: order.id });
  } catch (e) {
    console.error('订单处理出错：', e.message);
    res.status(500).json({ success: false, error: e.message });
  }
});

// ─── 接口：老公获取所有订单 ────────────────────────────────────
app.get('/orders', (req, res) => {
  res.json(orders);
});

// ─── 接口：获取照片 ────────────────────────────────────────────
app.get('/photo/:filename', (req, res) => {
  const filePath = path.join(__dirname, 'photos', req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(path.resolve(filePath));
  } else {
    res.status(404).send('Not found');
  }
});

// ─── 接口：更新订单状态 ────────────────────────────────────────
app.patch('/order/:id/status', (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id));
  if (order) {
    order.status = req.body.status;
    res.json({ success: true });
  } else {
    res.status(404).json({ success: false });
  }
});

// ─── 启动服务器（Render 要求用 process.env.PORT）─────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 老婆点菜服务器已启动，端口：${PORT}`);
});
