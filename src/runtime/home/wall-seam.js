/* A reserved lane changes world geometry; it is independent of tileGap. */
(() => {
 class WallSeam {
  constructor(row=4,size=56){this.axis='horizontal';this.row=row;this.size=size;}
  offset(row){return row>=this.row?this.size:0;}
  rect(columns,cell,tileGap){const pitch=cell+tileGap;return{x:0,y:this.row*pitch-tileGap,width:columns*pitch-tileGap,height:this.size};}
  gridY(pixel,cell,tileGap){const top=this.row*(cell+tileGap)-tileGap;return pixel<top?pixel:pixel<top+this.size?top:pixel-this.size;}
  select(rowCount,preferred=4){return Math.max(0,Math.min(Math.max(0,rowCount),Math.round(preferred/4)*4));}
 }
 Folia.WallSeam=WallSeam;
})();
