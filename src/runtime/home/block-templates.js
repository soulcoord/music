/* Each authored block covers all sixteen cells exactly once. */
(() => {
 const rects=rows=>rows.map(([col,row,colSpan,rowSpan])=>({col,row,colSpan,rowSpan}));
 const a=rects([[0,0,2,2],[2,0,1,1],[3,0,1,2],[2,1,1,2],[0,2,1,2],[1,2,1,1],[3,2,1,2],[1,3,2,1]]);
 const b=rects([[0,0,2,1],[2,0,2,1],[0,1,1,2],[1,1,2,2],[3,1,1,2],[0,3,2,1],[2,3,1,1],[3,3,1,1]]);
 const mirror=slots=>slots.map(s=>({...s,col:4-s.col-s.colSpan}));
 const rotate=slots=>slots.map(s=>({col:4-s.row-s.rowSpan,row:s.col,colSpan:s.rowSpan,rowSpan:s.colSpan}));
 Folia.wallBlockTemplates=Object.freeze([a,b,mirror(a),rotate(b)].map((slots,index)=>Object.freeze({id:'ABCD'[index],cols:4,rows:4,slots:Object.freeze(slots.map(Object.freeze))})));
 // Sparse walls are complete connected mini-compositions, not scattered omissions
 // from an eight-slot block. Every internal edge retains the same tile gap.
 Folia.wallPartialCompositions={
  1:{rows:2,slots:rects([[1,0,2,2]])},
  2:{rows:2,slots:rects([[0,0,2,2],[2,0,2,2]])},
  3:{rows:2,slots:rects([[0,0,2,2],[2,0,2,1],[2,1,2,1]])},
  4:{rows:2,slots:rects([[0,0,2,2],[2,0,2,1],[2,1,1,1],[3,1,1,1]])},
  5:{rows:3,slots:rects([[0,0,2,2],[2,0,2,2],[0,2,2,1],[2,2,1,1],[3,2,1,1]])},
  6:{rows:3,slots:rects([[0,0,2,2],[2,0,2,1],[2,1,1,2],[3,1,1,2],[0,2,1,1],[1,2,1,1]])},
  7:{rows:4,slots:rects([[0,0,2,2],[2,0,2,1],[2,1,2,1],[0,2,2,1],[2,2,2,1],[0,3,2,1],[2,3,2,1]])}
 };
 // In a shared block row, every neighbour occupies the same four-row height.
 // A balanced row has at least four items per block, so no giant filler tile is needed.
 Folia.wallRowCompositions={
  1:{rows:4,slots:rects([[0,0,4,4]])},
  2:{rows:4,slots:rects([[0,0,2,4],[2,0,2,4]])},
  3:{rows:4,slots:rects([[0,0,2,4],[2,0,2,2],[2,2,2,2]])},
  4:{rows:4,slots:rects([[0,0,2,2],[2,0,2,2],[0,2,2,2],[2,2,2,2]])},
  5:{rows:4,slots:rects([[0,0,2,2],[2,0,2,2],[0,2,2,2],[2,2,2,1],[2,3,2,1]])},
  6:{rows:4,slots:rects([[0,0,2,2],[2,0,2,2],[0,2,2,1],[0,3,2,1],[2,2,1,2],[3,2,1,2]])},
  7:{rows:4,slots:rects([[0,0,2,2],[2,0,2,1],[2,1,2,1],[0,2,1,2],[1,2,1,2],[2,2,2,1],[2,3,2,1]])}
 };
 const four=rects([[0,0,2,4],[2,0,2,2],[2,2,1,2],[3,2,1,2]]);
 Folia.wallFourCompositions={A:Folia.wallRowCompositions[4],B:{rows:4,slots:four},C:{rows:4,slots:mirror(four)},D:{rows:4,slots:four.map(s=>({...s,row:4-s.row-s.rowSpan}))}};
})();
