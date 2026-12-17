FROM node:alpine AS builder
# Set the working directory
WORKDIR /app/client
# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY

ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY

# Install dependencies
RUN npm ci && npm cache clean --force
# Copy the entire client directory to the working directory
COPY . ./
# Build the production version of the React app
RUN npm run build

FROM caddy:2-alpine
WORKDIR /app/client
COPY --from=builder /app/client/dist ./dist
