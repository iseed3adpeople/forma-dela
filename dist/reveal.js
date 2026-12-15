if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(items=>{
    for(const entry of items)if(entry.isIntersecting){
      entry.target.animate([{opacity:.18,transform:'translateY(25px)'},{opacity:1,transform:'none'}],{duration:650,easing:'cubic-bezier(.16,1,.3,1)'});
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.block h2,.feature>*,.steps,figure,.episodes section').forEach(el=>observer.observe(el));
}
