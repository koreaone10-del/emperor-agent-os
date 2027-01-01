import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTask,cacheKeyFor,isPersonalTask,isCacheable,classifyTask,extractKeywords,
  patternKeyFor,orderModels,modelScore,applyRating,shouldEvictAnswer,swarmScore,chooseExecution}
  from '../src/swarm-core.js';

test('normalization makes near-identical Arabic tasks share a cache key',()=>{
  assert.equal(normalizeTask('  اِشْرَحْ لي الذَّكاءَ الاصطناعي!! '),normalizeTask('اشرح لي الذكاء الاصطناعي'));
  assert.equal(cacheKeyFor('اشرح لي الذكاء الاصطناعي','fast','ar'),
               cacheKeyFor('اِشْرَحْ لي الذكاء الاصطناعي؟','fast','ar'));
  assert.notEqual(cacheKeyFor('اشرح لي الذكاء الاصطناعي','fast','ar'),
                  cacheKeyFor('اشرح لي الذكاء الاصطناعي','swarm','ar'));
});
test('personal or account tasks are never cacheable',()=>{
  assert.equal(isPersonalTask('بريدي هو test@example.com'),true);
  assert.equal(isPersonalTask('my password is hunter2'),true);
  assert.equal(isPersonalTask('انشر لي هذا على حسابي'),true);
  assert.equal(isCacheable('اشرح لي التمثيل الضوئي ببساطة',[]),true);
  assert.equal(isCacheable('اشرح لي التمثيل الضوئي ببساطة',[{role:'user',content:'x'}]),false);
  assert.equal(isCacheable('مرحبا',[]),false);
});
test('classification and keywords feed pattern keys',()=>{
  assert.equal(classifyTask('اكتب لي خطة مشروع تطبيق توصيل').category,'plan');
  assert.equal(classifyTask('اشرح لي ما هو الذكاء الاصطناعي').category,'explain');
  assert.ok(extractKeywords('خطة مشروع تطبيق توصيل طعام').includes('مشروع'));
  assert.equal(patternKeyFor('خطة مشروع توصيل'),patternKeyFor('خطة مشروع توصيل!'));
});
test('adaptive routing prefers proven models and drops failing tiers',()=>{
  const stats={
    'good':{calls:20,ok:19,totalMs:19000,ratingSum:8,ratingCount:10},
    'bad':{calls:20,ok:4,totalMs:40000,ratingSum:-5,ratingCount:10},
  };
  assert.ok(modelScore(stats.good)>modelScore(stats.bad));
  assert.equal(orderModels(['bad','good'],stats)[0],'good');
  // Preferred tier kept while healthy, abandoned when clearly failing.
  assert.equal(orderModels(['good','bad'],stats,'good')[0],'good');
  assert.equal(orderModels(['bad','good'],stats,'bad')[0],'good');
});
test('ratings accumulate and bad cached answers are evicted',()=>{
  let cur={ratingSum:0,ratingCount:0};
  cur=applyRating(cur,1);cur=applyRating(cur,-1);cur=applyRating(cur,-1);
  assert.deepEqual(cur,{ratingSum:-1,ratingCount:3});
  assert.equal(shouldEvictAnswer({ratingSum:-3,ratingCount:3}),true);
  assert.equal(shouldEvictAnswer({ratingSum:2,ratingCount:3}),false);
  assert.equal(shouldEvictAnswer({ratingSum:-1,ratingCount:1}),false);
});
test('swarm score grows with real counters and stays bounded',()=>{
  const empty=swarmScore({});
  const busy=swarmScore({activeNodes:50,tasksServed:5000,cacheHitRate:0.6,avgLatencyMs:900,patterns:120,ratingSum:40,ratingCount:50});
  assert.ok(busy>empty);
  assert.ok(busy<=100&&empty>=0);
});
test('trivial tasks auto-fast to protect the free quota',()=>{
  assert.equal(chooseExecution('swarm',classifyTask('مرحبا كيف حالك')).execution,'fast');
  assert.equal(chooseExecution('swarm',classifyTask('اكتب خطة مشروع كاملة مفصلة خطوة بخطوة لتطبيق توصيل مع دراسة السوق والمخاطر')).execution,'swarm');
  assert.equal(chooseExecution('fast',classifyTask('اشرح الذكاء الاصطناعي')).execution,'fast');
});
