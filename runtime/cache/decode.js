self.onmessage=async({data})=>{
 try{
  const bitmap=await createImageBitmap(data,{imageOrientation:'flipY',colorSpaceConversion:'none'});
  postMessage(bitmap,[bitmap]);
 }catch{postMessage(null)}
};