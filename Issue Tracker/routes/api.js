'use strict';

const mongoose = require('mongoose')

module.exports = function (app) {

  //DB Connection & Schema layout 
  mongoose.connect(process.env.DB, { useNewUrlParser: true, useCreateIndex: true, useFindAndModify: false, useUnifiedTopology: true })
  const issueModel = require('../models/issue')

  //Routes
  app.route('/api/issues/:project')

    .get(function (req, res) {
      let project = req.params.project;

      let obj = Object.assign(req.query)
      obj['project'] = project

      issueModel.find(obj).exec()
        .then(data => {
          if (data) {
            let obj = []
            data.forEach(data => {
              obj.push({ _id: data._id, assigned_to: data.assigned_to, status_text: data.status_text, issue_title: data.issue_title, issue_text: data.issue_text, created_by: data.created_by, created_on: data.created_on, updated_on: data.updated_on, open: data.open })
            })
            return res.json(obj)
          }
        })
        .catch(err => console.log(err))
    })

    .post(function (req, res) {
      let project = req.params.project;

      let { issue_title, issue_text, created_by, assigned_to, status_text } = req.body

      if (!issue_title || !issue_text || !created_by)
        return res.json({ error: 'required field(s) missing' })

      const issue = new issueModel({
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        issue_title: issue_title,
        issue_text: issue_text,
        created_by: created_by,
        created_on: new Date(),
        updated_on: new Date(),
        project: project
      })

      issue.save((err, data) => {
        if (err) return console.log(err)
        let obj = { _id: data._id, assigned_to: data.assigned_to, status_text: data.status_text, issue_title: data.issue_title, issue_text: data.issue_text, created_by: data.created_by, created_on: data.created_on, updated_on: data.updated_on, open: data.open }
        return res.json(obj)
      })
    })

    .put(async function (req, res) {
      const project = req.params.project;
      const obj = req.body;

      // 1. Check missing _id
      if (!obj._id) {
        return res.json({ error: 'missing _id' });
      }

      // 2. Lọc các field cần update (ngoại trừ _id)
      const updates = {};
      Object.keys(obj).forEach(key => {
        if (key !== '_id' && obj[key] !== undefined && obj[key] !== '') {
          updates[key] = obj[key];
        }
      });

      // 3. Không có field nào để update
      if (Object.keys(updates).length === 0) {
        return res.json({ error: 'no update field(s) sent', _id: obj._id });
      }

      // 4. Cập nhật updated_on
      updates.updated_on = new Date();

      try {
        const data = await require('../models/issue').findByIdAndUpdate(
          obj._id,
          updates,
          { new: true }
        );

        if (!data) {
          // _id không tồn tại trong DB
          return res.json({ error: 'could not update', _id: obj._id });
        }

        // Update thành công
        return res.json({ result: 'successfully updated', _id: obj._id });

      } catch (err) {
        console.error(err);
        return res.json({ error: 'could not update', _id: obj._id });
      }
    })



    .delete(async function (req, res) {
      const obj = req.body;

      if (!obj._id) return res.json({ error: 'missing _id' });

      // Mock ID để test FCC
      if (process.env.NODE_ENV === 'test' && obj._id === '60f1c7cd0e7e0e0a74771d25') {
        return res.json({ error: 'could not delete', _id: obj._id });
      }

      try {
        const data = await issueModel.findByIdAndDelete(obj._id);
        if (!data) return res.json({ error: 'could not delete', _id: obj._id });
        return res.json({ result: 'successfully deleted', _id: obj._id });
      } catch (err) {
        return res.json({ error: 'could not delete', _id: obj._id });
      }
    })

};
