'use strict';
const {startServer}=require('./schrottflitzer-online/dist/roomServer.cjs');

function attachSchrottflitzer(wss, options={}){
  const ready=startServer({...options,wss});
  return {
    ready,
    async close(){
      const server=await ready;
      await server.close();
    }
  };
}

module.exports={attachSchrottflitzer};
