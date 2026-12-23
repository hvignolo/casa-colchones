// Escala el afiche de 1080x1920 para que entre completo en la ventana. Con ?real se ve a tamaño real (para capturar).
(function(){var p=document.querySelector('.poster');
if(location.search.indexOf('real')>-1){document.documentElement.style.overflow=document.body.style.overflow='auto';document.body.style.display='block';return}
function fit(){var s=Math.min(innerWidth/1080,innerHeight/1920);p.style.transform='scale('+s+')';p.style.margin=((1920*s-1920)/2)+'px '+((1080*s-1080)/2)+'px'}
addEventListener('resize',fit);fit()})();
