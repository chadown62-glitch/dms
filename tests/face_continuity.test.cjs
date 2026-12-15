'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {FaceContinuity}=require('../src/core.js');
test('brief interruption does not invalidate existing reference',()=>{const c=new FaceContinuity();assert.equal(c.update(0,false),false);assert.equal(c.update(349,false),false);assert.equal(c.update(349,true),false);assert.equal(c.update(351,false),false)});
test('prolonged loss invalidates exactly once and repeats after return',()=>{const c=new FaceContinuity();assert.equal(c.update(100,false),false);assert.equal(c.update(449,false),false);assert.equal(c.update(450,false),true);assert.equal(c.update(900,false),false);assert.equal(c.update(901,true),false);assert.equal(c.update(1000,false),false);assert.equal(c.update(1350,false),true)});
test('alternating valid geometry and missing samples do not accumulate loss',()=>{const c=new FaceContinuity();for(let i=0;i<1000;i++)assert.equal(c.update(i*100,i%2===0),false)});
test('returning geometry cannot bypass elapsed loss boundary',()=>{const c=new FaceContinuity();assert.equal(c.update(100,false),false);assert.equal(c.update(400,false),false);assert.equal(c.update(450,true),true);assert.equal(c.update(500,true),false)});
