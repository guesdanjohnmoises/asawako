// Store media directly: JPEG, MP4 and MP3 files are already compressed.
async function makeZip(entries) {
  const table = Uint32Array.from({length:256}, (_, n) => {
    for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
    return n>>>0;
  });
  const parts=[], central=[];
  let offset=0, centralSize=0;
  if(entries.size>=65535) throw Error('Please export fewer files.');
  for(const [path,file] of entries) {
    const name=new TextEncoder().encode(path);
    if(offset+file.size+name.length+30>=0xffffffff) throw Error('Please keep the exported ZIP below 4 GB.');
    let crc=0xffffffff;
    const reader=file.stream().getReader();
    for(;;) {
      const {done,value}=await reader.read();
      if(done) break;
      for(const byte of value) crc=table[(crc^byte)&255]^(crc>>>8);
    }
    crc=(crc^0xffffffff)>>>0;
    const local=new DataView(new ArrayBuffer(30)), dir=new DataView(new ArrayBuffer(46));
    local.setUint32(0,0x04034b50,true); dir.setUint32(0,0x02014b50,true); dir.setUint16(4,20,true);
    for(const [header,start] of [[local,4],[dir,6]]) {
      header.setUint16(start,20,true); header.setUint16(start+2,0x800,true);
      header.setUint16(start+8,33,true); header.setUint32(start+10,crc,true);
      header.setUint32(start+14,file.size,true); header.setUint32(start+18,file.size,true);
      header.setUint16(start+22,name.length,true);
    }
    dir.setUint32(42,offset,true);
    parts.push(local.buffer,name,file); central.push(dir.buffer,name);
    offset+=30+name.length+file.size; centralSize+=46+name.length;
  }
  if(offset+centralSize+22>=0xffffffff) throw Error('Please keep the ZIP below 4 GB.');
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.size,true);end.setUint16(10,entries.size,true);
  end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
  return new Blob([...parts,...central,end.buffer],{type:'application/zip'});
}
