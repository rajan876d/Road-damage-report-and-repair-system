export const getPriorityLabel = (score) => {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 40) return "Medium";
  return "Low";
};

export const getPriorityBadgeClasses = (score) => {
  if (score >= 80) {
    return "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200";
  }
  if (score >= 60) {
    return "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200";
  }
  if (score >= 40) {
    return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200";
  }
  return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
};
