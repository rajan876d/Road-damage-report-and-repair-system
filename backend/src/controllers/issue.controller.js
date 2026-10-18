import issueService from "../services/issue.service.js";

 const createIssue = async (req, res) => {
  try {
    const { issue, merged } = await issueService.createIssue(req.user.id, req.body);
    res.status(merged ? 200 : 201).json({
      message: merged ? "Added to an existing report" : "Report created",
      issue,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getPriorityList = async (req, res) => {
  try {
    const list = await issueService.getPriorityList();
    res.status(200).json(list);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getMyReports = async (req, res) => {
  try {
    const reports = await issueService.getMyReports(req.user.id);
    res.status(200).json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export default { createIssue, getMyReports, getPriorityList };