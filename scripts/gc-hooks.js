// Force garbage collection more frequently in development
if (process.env.NODE_ENV === 'development') {
  setInterval(() => {
    if (global.gc) {
      global.gc();
      console.log('[GC] Manual garbage collection triggered');
    }
  }, 30000); // Run every 30 seconds
}