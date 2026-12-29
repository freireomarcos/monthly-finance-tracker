var theme = null;
try {
  theme = localStorage.getItem('monthly-finance-theme');
} catch (e) {}
if (theme !== 'light') {
  document.documentElement.setAttribute('data-theme', 'dark');
}
