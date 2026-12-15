import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const isBuild = process.argv.includes('--serverless')
const packaged = isBuild ? (await import('@sparticuz/chromium')).default : null
const options = {
  executablePath: packaged ? await packaged.executablePath() : process.env.CHROME_PATH,
  args: packaged
    ? [...packaged.args.filter(a=>!a.includes('single-process') && !a.includes('disable-gpu')),
       '--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
    : ['--enable-unsafe-swiftshader'],
}
const errors = []
const browser = await chromium.launch(options)
let site
try {
  site = await preview({ configFile:false, preview:{port:4173,host:'127.0.0.1',strictPort:true,open:false} })
  const home = 'http://127.0.0.1:4173/'
  const standalone = pathToFileURL(resolve('dist/The-Hallmark.html')).href
  const records = await browser.newPage({viewport:{width:375,height:800}})
  await records.goto(standalone+'?view=tower&data=photos')
  await records.locator('[data-wetland] summary').click()
  await records.locator('[data-aerial]').waitFor({state:'visible'})
  assert.ok(await records.locator('.recordsPage').evaluate(el=>el.scrollWidth<=el.clientWidth))
  assert.equal(await records.locator('canvas').count(),0)
  await records.close()
  console.log('QA offline source panel OK')
  const tests = process.argv.find(s=>s.startsWith('--cases='))?.slice(8).split(',') || ['evening','morning']
  const scenes = {
    evening:['?view=tower&marina=2024&quality=low',1050,750,true],
    main:['?view=tower&quality=low',1280,864,false],
    morning:['?view=corner&marina=2024&quality=low',1050,676,false],
    profile:['?view=profile&quality=low',1080,720,false],
    hdr:['?view=tower&quality=high',945,675,false],
    front:['?view=front&quality=low',960,720,false],
    lobby:['?mode=walk&room=Reception&quality=low',960,640,true],
    cutaway:['?mode=cutaway&floor=18&quality=low',960,640,false],
    boardroom:['?mode=walk&room=Boardroom&floor=23&quality=low',960,640,true],
  }
  for(const key of tests){
    const [query,width,height,offline]=scenes[key]
    const page=await browser.newPage({viewport:{width,height}})
    page.setDefaultTimeout(210000)
    page.on('pageerror',err=>errors.push(String(err).slice(0,340)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    const remote=[]
    page.on('request',req=>{
      const u=req.url()
      if(/^https?:/.test(u)&&(offline||!u.startsWith(home)))remote.push(u.slice(0,100))
    })
    await page.addInitScript(()=>{
      const gl=WebGL2RenderingContext.prototype
      let draws=0, triangles=0
      for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
        const send=gl[method]
        gl[method]=function(...args){
          draws++
          triangles+=args[method.includes('Elements')?1:2]*(method.includes('Instanced')?args.at(-1):1)/3
          return send.apply(this,args)
        }
      }
      const tick=()=>{
        if(draws)window.frameStats={frames:(window.frameStats?.frames||0)+1,draws,triangles:Math.round(triangles)}
        draws=triangles=0
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    try{
      await page.goto((offline?standalone:home)+query,{waitUntil:'domcontentloaded'})
      await page.locator('#arrival').waitFor({state:'detached'})
      await page.waitForFunction(()=>window.frameStats?.frames>=2,null,{polling:200})
      const stats=await page.evaluate(()=>window.frameStats)
      assert.ok(stats.triangles>10000)
      assert.deepEqual(remote,[])
      assert.deepEqual(errors,[])
      const shot=await page.screenshot({type:'jpeg',quality:91,timeout:180000})
      const ref=shot.toString('base64')
      assert.ok(shot.byteLength>18000)
      const samples=await page.evaluate(async str=>{
        const img=new Image()
        img.src='data:image/jpeg;base64,'+str
        await img.decode()
        const buffer=document.createElement('canvas')
        buffer.width=img.width;buffer.height=img.height
        const ctx=buffer.getContext('2d',{willReadFrequently:true})
        ctx.drawImage(img,0,0)
        const median=(x,y,w,h)=>{
          const a=ctx.getImageData(x*img.width,y*img.height,w*img.width,h*img.height).data
          return [0,1,2].map(ch=>{
            const b=a.filter((v,i)=>i%4===ch).sort()
            return b[Math.floor(b.length/2)]
          })
        }
        return { sky:median(.64,.21,.11,.10),water:median(.959,.764,.025,.015),glass:median(.46,.255,.04,.1) }
      },ref)
      if(key==='evening'||key==='hdr'){
        assert.ok(samples.sky[1]>78 && samples.sky[2]>114)
        assert.ok(samples.water[2]>52 && samples.water[2]>samples.water[1]+16)
      }
      console.log('QA',key,JSON.stringify({stats,samples,size:shot.byteLength}))
      writeFileSync('dist/check-'+key+'.jpg',shot)
      if(isBuild)writeFileSync('dist/check-'+key+'.json',JSON.stringify({key,width,height,ref}))
    } finally {
      if(errors.length)console.log('QA errors',errors.slice(0,4))
      await page.close()
    }
  }
}finally{
  await browser.close()
  if(site)await site.close()
}
