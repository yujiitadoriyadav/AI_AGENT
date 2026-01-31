import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

import readlineSync from 'readline-sync';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


const History=[];
// function 
function sum({num1,num2}){
    return num1+num2;
}
function prime({num}){
    if(num<2) return false;
    for(let i=2;i<=Math.sqrt(num);i++){
       if(num%i==0) return false;
    }

    return true;
}
async function getCryptoPrice({coin}){
   const response = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coin}`)
   const data = await response.json();
   return data;
}
// declarataion 
const sumDeclaration ={
    name:'sum',
    description:'Get the sum of 2 numbers',
    parameters:{
        type:'object',
        properties:{
            num1:{
                type:'number',
                description:'It will be first number for addition ex: 10 '
            },
            num2:{
                type:'number',
                description:'It will be second number for addition ex: 13 '
            }

        },
        required:['num1','num2']
    }
}
const primeDeclaration ={
    name:'prime',
    description:'check number is prime or not ',
    parameters:{
        type:'object',
        properties:{
            num:{
                type:'number',
                description:'It will be number to find it is prime or not ex 17'
            }
        },
        required:['num']
    }
}
const cryptoDeclaration ={
    name:'getCryptoPrice',
    description:'Get the current price of any crypto currency like bitcoin ',
    parameters:{
        type:'object',
        properties:{
            coin:{
                type:'string',
                description:'It will be the crypto currency name ,like bitcoin'
            }
        },
        required:['coin']
    }
}

const availableTools={
    sum:sum,
    prime:prime,
    getCryptoPrice:getCryptoPrice
}


// async function runAgent(userProblem){

//     History.push({
//         role:'user',
//         parts:[{text:userProblem}]
//     });
//    while(true){
   
//   const response = await ai.models.generateContent({
//     model: "gemini-3-flash-preview",
//     contents:History,
//      config: {
//       tools:[{
//            functionDeclarations :[sumDeclaration,primeDeclaration,cryptoDeclaration]
//       }],
//      },
//    });

//     // check response is for using toolsor response 

//     if(response.functionCalls && response.functionCalls.length>0){
//        const {name,args} =response.functionCalls[0];
//        const funCall = availableTools[name];
//        const result = await funCall(args);

//     const functionResponsePart = {
//       name: name,
//       response: {
//         result: result,
//       },
//     }; 
//       //model 
//      History.push({
//       role: "model",
//       parts: [
//         {
//           functionCall: response.functionCalls[0],
//         },
//        ],
//      });

//      // result ko history me dalo 
//      History.push({
//       role: "user",
//       parts: [
//         {
//           functionResponse: functionResponsePart,
//         },
//       ],
//     });

//     }
//     else{
//     History.push({
//         role:'model',
//         parts:[{text:response.text}]
//     })
//     console.log(response.text);
//     break;
//     }
//   }
// }
async function runAgent(userProblem) {
  History.push({
    role: "user",
    parts: [{ text: userProblem }],
  });

  while (true) {
    const response = await ai.models.generateContent({
     model: "models/gemini-2.5-flash",
      contents: History,
      config: {
        systemInstruction:`you are an AI agent , you have access of 3 available tools to find sum of 2 numbers , get crypto price of any currency and check the number is prime or not 
         sue these tool swhenever required to confirm user query
         If user ask general question you vcna answer it directly if you don't need help of tjhese three tools `,
        tools: [
          {
            functionDeclarations: [
              sumDeclaration,
              primeDeclaration,
              cryptoDeclaration,
            ],
          },
        ],
      },
    });

    const parts = response.candidates[0].content.parts;

    const functionCallPart = parts.find(p => p.functionCall);

    // ✅ CASE 1: Model wants to call a function
    if (functionCallPart) {
      const { name, args } = functionCallPart.functionCall;

      const tool = availableTools[name];
      const result = await tool(args);

      // 1️⃣ push model functionCall
      History.push({
        role: "model",
        parts: [functionCallPart],
      });

      // 2️⃣ push user functionResponse (VERY IMPORTANT)
      History.push({
        role: "user",
        parts: [
          {
            functionResponse: {
              name,
              response: { result },
            },
          },
        ],
      });

    } else {
      // ✅ CASE 2: Normal text response
      const text = parts[0].text;
      console.log(text);

      History.push({
        role: "model",
        parts: [{ text }],
      });
      break;
    }
  }
}

async function main(){
  const userProblem = readlineSync.question("Ask me anything--> ");
  await runAgent(userProblem);
  main();
}

//  const models = await ai.models.list();
// console.log(models);

// lllm kya karega  --- 1) function ko call karna 2) kya ragument pass karna hai 
main();
