# Audio Segmentation React Prototype

## Overview

This repository contains a sample Python function and React application designed to be used with AWS services to display retrieved audio files. 

The goal is to use this function (`displayAudio`) to invoke another Lambda function (ie: `getAudio`) that returns a URL to an audio file. This URL will then be loaded into the frontend to allow users to view the audio with WaveSurfer elements.

The current Lambda function covers the following API endpoint:
- **GET /preview/{id}**: Invokes another Lambda function that returns a signed S3 URL, then loads the URL into an HTML file for audio preview access.

## Project Requirements

To run and deploy this project, you'll need the following:

- AWS Account with access to **API Gateway**, **Lambda**, **RDS** (PostgreSQL), and **S3**.
- A Lambda function that returns a signed URL to an audio file stored in S3
- `boto3` and `psycopg2` Python packages for interacting with AWS services and the PostgreSQL database.
- A built version of the React application to be stored in S3

## Deployment Instructions
### Step 1: Create and Deploy Lambda Functions
- Use AWS Lambda to create the needed functions.
- Upload the necessary packages (via a zip file or Lambda layers) to ensure that boto3 and psycopg2 are available in the Lambda execution environment.
- Upload to AWS Lambda (deploy function on AWS Lambda with sufficient permissions to connect to RDS, S3, and to invoke another Lambda function).
### Step 2: Set Up API Gateway
- Create API Gateway and a new REST API (if needed).
- Create routes for the necessary endpoints.
- Connect API Gateway to Lambda:
  - Link each API route to its respective Lambda function via Lambda Integration.
- Deploy API (to a stage and note the Invoke URL for making requests).
### Step 3: Build React Application
- Clone React application files
- Install dependencies and build for production
### Step 4: Upload React frontend to S3
- Go to the relevant AWS S3 bucket and upload the built application
- Modify the displayAudio function to reference the appropriate S3 links
- Test the API endpoint

## Resources
- [WaveSurfer.js Documentation](https://wavesurfer.js.org/)
- [React Documentation](https://react.dev/)
- [Record Audio in JS](https://franzeus.medium.com/record-audio-in-js-and-upload-as-wav-or-mp3-file-to-your-backend-1a2f35dea7e8)