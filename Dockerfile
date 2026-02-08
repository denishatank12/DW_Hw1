# Dockerfile for HW1 Blog Application
# Uses nginx to serve the static HTML/JS files

FROM nginx:alpine

# Copy the static HTML and JS files to nginx's default directory
COPY public/index.html /usr/share/nginx/html/index.html
COPY public/script.js /usr/share/nginx/html/script.js

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
